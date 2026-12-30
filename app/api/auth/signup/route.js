import {randomUUID} from 'node:crypto';
import {validateSignup} from '../../../../lib/auth';
import {findUserByEmail,createUser,createEmailVerification,dbMode} from '../../../../lib/server/store';
import {hashPassword,startSession,rateLimited,clientIp,readJson,json,csrfBlocked,appBaseUrl,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {mailConfigured,sendMail,emailVerifyMail} from '../../../../lib/server/mail';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(rateLimited('signup:'+clientIp(req),10))return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const v=validateSignup(data);
 if(!v.ok)return json({ok:false,code:'validation',errors:v.errors,message:'তথ্যগুলো ঠিক করে দিন'},422);
 if(await findUserByEmail(v.value.email))
  return json({ok:false,code:'email_exists',errors:{email:'এই email দিয়ে আগেই account আছে — login করুন'},message:'এই email দিয়ে আগেই account আছে'},409);
 const user=await createUser({id:randomUUID(),...v.value,
  passwordHash:await hashPassword(data.password)});
 let mailSent=false;
 if(mailConfigured()){
  const token=await createEmailVerification(user.id);
  const link=appBaseUrl(req)+'/verify-email?token='+encodeURIComponent(token);
  mailSent=(await sendMail({to:user.email,...emailVerifyMail(user.name,link)})).sent;
 }
 const cookie=await startSession(user.id,true,req);
 const pending=user.status!=='approved';
 return json({ok:true,user,mode:dbMode(),mailSent,
  message:'Account তৈরি হয়েছে'+(mailSent?' — email-এ verification link পাঠানো হয়েছে':'')
   +(pending?'। Merchant approval পেলে checkout live হবে':'')},200,{'Set-Cookie':cookie});
 }catch(e){return databaseErrorResponse(e);}
}
