import {randomUUID} from 'node:crypto';
import {findUserByEmail,findUserByGoogleSub,createUser,linkGoogleSub,publicUser} from '../../../../../lib/server/store';
import {currentUser,startSession,appBaseUrl,databaseSetupResponse} from '../../../../../lib/server/auth';
import {googleConfigured,exchangeGoogleCode,verifyGoogleIdToken,GOOGLE_CALLBACK_PATH,OAUTH_COOKIE} from '../../../../../lib/server/google';
import {normalizeEmail} from '../../../../../lib/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Google callback. Linking rules (account-takeover defence):
//  - known google_sub            -> sign in
//  - link intent + logged in     -> attach to that account
//  - email matches + verified    -> link and sign in
//  - email matches, unverified   -> NO auto-link; password login first,
//                                   then link from Admin → Settings
//  - new email                   -> new pending merchant (onboarding
//                                   asks for the business name)
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const base=appBaseUrl(req);
 const fail=code=>Response.redirect(base+'/login?error='+code,302);
 if(!googleConfigured())return fail('google_not_configured');
 try{
 const url=new URL(req.url);
 const code=url.searchParams.get('code'),state=url.searchParams.get('state');
 const raw=(req.headers.get('cookie')||'').split(';')
  .map(p=>p.trim()).find(p=>p.startsWith(OAUTH_COOKIE+'='));
 if(!code||!raw)return fail('google_failed');
 let saved; try{saved=JSON.parse(Buffer.from(
  raw.slice(OAUTH_COOKIE.length+1),'base64url').toString('utf8'));}
 catch{return fail('google_failed');}
 if(!saved.state||saved.state!==state)return fail('google_failed');
 const idToken=await exchangeGoogleCode({code,verifier:saved.verifier,
  redirectUri:base+GOOGLE_CALLBACK_PATH});
 const claims=await verifyGoogleIdToken(idToken);
 const email=normalizeEmail(claims.email);

 const finish=async(userRow,path='/admin')=>{
  const cookie=await startSession(userRow.id,true,req);
  return new Response(null,{status:302,headers:{Location:base+path,
   'Set-Cookie':cookie}});
 };

 // Explicit link while logged in.
 if(saved.linkUserId){
  const me=await currentUser(req);
  if(!me||me.id!==saved.linkUserId)return fail('google_link_login');
  const taken=await findUserByGoogleSub(claims.sub);
  if(taken&&taken.id!==me.id)
   return Response.redirect(base+'/admin?google=taken#settings',302);
  await linkGoogleSub(me.id,claims.sub);
  return Response.redirect(base+'/admin?google=linked#settings',302);
 }

 const bySub=await findUserByGoogleSub(claims.sub);
 if(bySub)return finish(bySub);

 const byEmail=await findUserByEmail(email);
 if(byEmail){
  if(!byEmail.email_verified_at)return fail('google_link_required');
  await linkGoogleSub(byEmail.id,claims.sub);
  return finish(await findUserByEmail(email));
 }

 const user=await createUser({id:randomUUID(),
  name:String(claims.name||email.split('@')[0]).slice(0,60),
  business:'',email,phone:'',passwordHash:null,
  googleSub:claims.sub,emailVerifiedAt:new Date().toISOString()});
 const row=await findUserByEmail(email);
 return finish(row||user,'/admin?onboarding=1');
 }catch(e){console.error(e);return fail('google_failed');}
}
