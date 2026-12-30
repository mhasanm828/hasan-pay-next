// Server auth: scrypt password hashing + opaque session token in an
// httpOnly cookie. Only the SHA-256 hash of the token is stored.
import {randomBytes,scrypt,createHash,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createSession,deleteSession,userForSession,findUserByMerchantId,findUserByApiKeyHash,dbConfigured,SETUP_MESSAGE} from './store.js';
import {normalizeMerchantId} from '../merchant.js';

const scryptAsync=promisify(scrypt);
export const SESSION_COOKIE='hasanpay_session';

export async function hashPassword(password){
 const salt=randomBytes(16);
 const key=await scryptAsync(String(password),salt,64,{N:16384,r:8,p:1});
 return ['scrypt',16384,8,1,salt.toString('base64'),key.toString('base64')].join('$');
}
export async function verifyPassword(password,stored){
 try{
  const [kind,N,r,p,saltB64,hashB64]=String(stored||'').split('$');
  if(kind!=='scrypt')return false;
  // Cap stored params: a tampered hash must not turn verify into a DoS.
  if(![1024,2048,4096,8192,16384,32768].includes(+N)||+r<1||+r>16||+p<1||+p>4)return false;
  const expected=Buffer.from(hashB64,'base64');
  if(expected.length<16||expected.length>128)return false;
  const key=await scryptAsync(String(password),Buffer.from(saltB64,'base64'),
   expected.length,{N:+N,r:+r,p:+p});
  return key.length===expected.length&&timingSafeEqual(key,expected);
 }catch{return false;}
}
// Precomputed-format dummy so unknown-email logins cost the same
// scrypt work as wrong-password logins (no timing enumeration).
let dummyHash=null;
export async function verifyDummy(password){
 if(!dummyHash)dummyHash=await hashPassword(randomBytes(18).toString('base64'));
 return verifyPassword(password,dummyHash);
}
const tokenHash=t=>createHash('sha256').update(t).digest('hex');
export function cookieToken(req){
 const raw=req.headers.get('cookie')||'';
 for(const part of raw.split(';')){
  const [k,...v]=part.trim().split('=');
  if(k===SESSION_COOKIE)return decodeURIComponent(v.join('='));
 }
 return null;
}
const isHttps=req=>process.env.VERCEL==='1'||
 (req&&req.headers.get('x-forwarded-proto')==='https');
export async function startSession(userId,remember,req){
 const token=randomBytes(32).toString('base64url');
 const days=remember?30:1;
 const expires=new Date(Date.now()+days*864e5);
 await createSession(tokenHash(token),userId,expires);
 const secure=isHttps(req)?'; Secure':'';
 const maxAge=`; Max-Age=${days*86400}`; // always persistent: refresh/browser restart-এ login থাকবে
 return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${secure}${maxAge}`;
}
export async function endSession(req){
 const t=cookieToken(req);
 if(t)await deleteSession(tokenHash(t));
 const secure=isHttps(req)?'; Secure':'';
 return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax${secure}; Max-Age=0`;
}
export async function currentUser(req){
 const t=cookieToken(req);
 return t?userForSession(tokenHash(t)):null;
}
// Simple in-memory rate limit for auth endpoints (per IP+email).
const attempts=new Map();
export function rateLimited(key,limit=10,windowMs=15*60e3){
 const now=Date.now();
 if(attempts.size>5000) // prune so the map itself cannot grow unbounded
  for(const [k,v] of attempts)if(!v.length||now-v[v.length-1]>windowMs)attempts.delete(k);
 const list=(attempts.get(key)||[]).filter(t=>now-t<windowMs);
 list.push(now); attempts.set(key,list);
 return list.length>limit;
}
// CSRF defence-in-depth (on top of SameSite=Lax + JSON content-type):
// a browser request whose Origin is present must be same-host.
// Server-to-server calls send no Origin and are unaffected.
export function crossOrigin(req){
 const origin=req.headers.get('origin');
 if(!origin)return false;
 try{return new URL(origin).host!==new URL(req.url).host;}catch{return true;}
}
export const csrfBlocked=req=>crossOrigin(req)
 ?json({ok:false,code:'cross_origin',message:'ভুল অনুরোধ'},403):null;
export const clientIp=req=>(req.headers.get('x-forwarded-for')||'local').split(',')[0].trim();
export async function readJson(req,maxBytes=8192){
 if(!(req.headers.get('content-type')||'').includes('application/json'))
  return {error:'invalid_content_type',status:415};
 const text=await req.text();
 if(text.length>maxBytes)return {error:'too_large',status:413};
 try{return {data:JSON.parse(text||'{}')};}
 catch{return {error:'invalid_json',status:400};}
}
export const json=(body,status=200,headers={})=>Response.json(body,
 {status,headers:{'Cache-Control':'no-store',...headers}});

// Returns a 503 setup response when DATABASE_URL is missing, else null.
// Every data route calls this first — there is no demo fallback.
export function databaseSetupResponse(){
 return dbConfigured()?null:json({ok:false,code:'database_not_configured',
  mode:'setup-required',message:SETUP_MESSAGE},503);
}
export function databaseErrorResponse(e){
 if(e&&e.code==='database_not_configured')
  return json({ok:false,code:e.code,mode:'setup-required',message:e.message},503);
 console.error(e);
 return json({ok:false,code:'server_error',message:'সার্ভারে সমস্যা হয়েছে — Database সংযোগ যাচাই করুন'},500);
}

// Which merchant does this request belong to? Public checkout calls
// carry ?mid=HP-... (also accepted as ?merchantId=); admin calls without
// a mid fall back to the logged-in merchant's own account. No mid and
// no login is an error — data is never global any more.
export async function merchantForRequest(req){
 const u=new URL(req.url);
 const raw=u.searchParams.get('mid')||u.searchParams.get('merchantId')||'';
 if(raw){
  const mid=normalizeMerchantId(raw);
  if(!mid)return {ok:false,status:422,code:'invalid_merchant_id',
   message:'Merchant ID ঠিক নেই — সঠিক HP-XXXXXXXXXX ID লাগবে'};
  const row=await findUserByMerchantId(mid);
  if(!row)return {ok:false,status:404,code:'merchant_not_found',
   message:'এই Merchant ID-তে কোনো account পাওয়া যায়নি'};
  return {ok:true,public:true,userId:row.id,business:row.business,merchantId:row.merchant_id,status:row.status||'approved'};
 }
 const user=await currentUser(req);
 if(user)return {ok:true,public:false,userId:user.id,business:user.business,merchantId:user.merchantId,status:user.status};
 return {ok:false,status:422,code:'merchant_id_required',
  message:'Merchant ID লাগবে — link-এ ?mid=HP-XXXXXXXXXX থাকতে হবে'};
}

// Server-to-server API key auth: Authorization: Bearer hp_live_...
// Only the SHA-256 hash is stored; comparison is by hash lookup.
export function bearerToken(req){
 const h=req.headers.get('authorization')||'';
 const m=h.match(/^Bearer\s+(.+)$/i);
 return m?m[1].trim():null;
}
export async function merchantFromApiKey(req){
 const key=bearerToken(req);
 if(!key)return null;
 return findUserByApiKeyHash(createHash('sha256').update(key).digest('hex'));
}
export const appBaseUrl=req=>
 (process.env.APP_BASE_URL||process.env.NEXT_PUBLIC_SITE_URL||
  new URL(req.url).origin).replace(/\/$/,'');
