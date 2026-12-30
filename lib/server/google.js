// Google Sign-In (OAuth 2.0 authorization code + PKCE), env-gated:
// without GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET the button and the
// routes stay off. The id_token is verified server-side against
// Google's JWKS (signature, iss, aud, exp, email_verified) — claims
// from the browser are never trusted.
import {createHash,createPublicKey,verify as cryptoVerify,randomBytes} from 'node:crypto';

export const googleConfigured=()=>!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);
export const GOOGLE_CALLBACK_PATH='/api/auth/google/callback';
export const OAUTH_COOKIE='hasanpay_oauth';

export function pkcePair(){
 const verifier=randomBytes(32).toString('base64url');
 const challenge=createHash('sha256').update(verifier).digest('base64url');
 return {verifier,challenge};
}
export function googleAuthUrl({redirectUri,state,challenge}){
 const qs=new URLSearchParams({
  client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:redirectUri,
  response_type:'code',scope:'openid email profile',state,
  code_challenge:challenge,code_challenge_method:'S256',
  access_type:'online',prompt:'select_account'});
 return 'https://accounts.google.com/o/oauth2/v2/auth?'+qs.toString();
}
export async function exchangeGoogleCode({code,verifier,redirectUri}){
 const r=await fetch('https://oauth2.googleapis.com/token',{
  method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({code,client_id:process.env.GOOGLE_CLIENT_ID,
   client_secret:process.env.GOOGLE_CLIENT_SECRET,redirect_uri:redirectUri,
   grant_type:'authorization_code',code_verifier:verifier}),
  signal:AbortSignal.timeout(8000)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||!d.id_token)throw new Error('google_token_exchange_failed');
 return d.id_token;
}
const b64json=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
// Verify an id_token against a JWKS document. Exported separately so
// tests can pass their own key set; production fetches Google's.
export function verifyIdTokenWithJwks(token,jwks,{audience,nowSec=Math.floor(Date.now()/1000)}={}){
 const parts=String(token||'').split('.');
 if(parts.length!==3)throw new Error('bad_token');
 const header=b64json(parts[0]),claims=b64json(parts[1]);
 if(header.alg!=='RS256')throw new Error('bad_alg');
 const jwk=(jwks?.keys||[]).find(k=>k.kid===header.kid);
 if(!jwk)throw new Error('unknown_kid');
 const key=createPublicKey({key:jwk,format:'jwk'});
 const ok=cryptoVerify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),
  key,Buffer.from(parts[2],'base64url'));
 if(!ok)throw new Error('bad_signature');
 if(!['accounts.google.com','https://accounts.google.com'].includes(claims.iss))
  throw new Error('bad_iss');
 if(audience&&claims.aud!==audience)throw new Error('bad_aud');
 if(!claims.exp||claims.exp<nowSec)throw new Error('expired');
 if(claims.email_verified!==true&&claims.email_verified!=='true')
  throw new Error('email_not_verified');
 if(!claims.sub||!claims.email)throw new Error('missing_claims');
 return claims;
}
let jwksCache=null,jwksAt=0;
export async function verifyGoogleIdToken(token){
 if(!jwksCache||Date.now()-jwksAt>3600e3){
  const r=await fetch('https://www.googleapis.com/oauth2/v3/certs',
   {signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw new Error('jwks_fetch_failed');
  jwksCache=await r.json(); jwksAt=Date.now();
 }
 return verifyIdTokenWithJwks(token,jwksCache,{audience:process.env.GOOGLE_CLIENT_ID});
}
