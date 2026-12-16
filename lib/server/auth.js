// Server auth: scrypt password hashing + opaque session token in an
// httpOnly cookie. Only the SHA-256 hash of the token is stored.
import {randomBytes,scrypt,createHash,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createSession,deleteSession,userForSession,dbConfigured,SETUP_MESSAGE} from './store.js';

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
  const expected=Buffer.from(hashB64,'base64');
  const key=await scryptAsync(String(password),Buffer.from(saltB64,'base64'),
   expected.length,{N:+N,r:+r,p:+p});
  return key.length===expected.length&&timingSafeEqual(key,expected);
 }catch{return false;}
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
 const maxAge=remember?`; Max-Age=${30*86400}`:'';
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
 const list=(attempts.get(key)||[]).filter(t=>now-t<windowMs);
 list.push(now); attempts.set(key,list);
 return list.length>limit;
}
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
