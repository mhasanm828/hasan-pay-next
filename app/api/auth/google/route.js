import {randomBytes} from 'node:crypto';
import {currentUser,json,appBaseUrl,databaseSetupResponse} from '../../../../lib/server/auth';
import {googleConfigured,googleAuthUrl,pkcePair,GOOGLE_CALLBACK_PATH,OAUTH_COOKIE} from '../../../../lib/server/google';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Start Google sign-in. ?link=1 (while logged in) links Google to the
// current account instead of signing in — the safe path when the
// email account exists but was never verified.
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 if(!googleConfigured())
  return json({ok:false,code:'google_not_configured',message:'Google sign-in এখনো চালু হয়নি'},503);
 const url=new URL(req.url);
 const link=url.searchParams.get('link')==='1';
 const user=link?await currentUser(req):null;
 if(link&&!user)
  return Response.redirect(appBaseUrl(req)+'/login?error=google_link_login',302);
 const state=randomBytes(24).toString('base64url');
 const {verifier,challenge}=pkcePair();
 const payload=Buffer.from(JSON.stringify(
  {state,verifier,linkUserId:user?.id||null})).toString('base64url');
 const secure=process.env.VERCEL==='1'||url.protocol==='https:'?'; Secure':'';
 const authUrl=googleAuthUrl({
  redirectUri:appBaseUrl(req)+GOOGLE_CALLBACK_PATH,state,challenge});
 return new Response(null,{status:302,headers:{Location:authUrl,
  'Set-Cookie':`${OAUTH_COOKIE}=${payload}; Path=/; HttpOnly; SameSite=Lax${secure}; Max-Age=600`}});
}
