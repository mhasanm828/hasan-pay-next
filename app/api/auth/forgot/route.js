import {normalizeEmail,isValidEmail} from '../../../../lib/auth';
import {findUserByEmail,createPasswordReset} from '../../../../lib/server/store';
import {rateLimited,clientIp,readJson,json,csrfBlocked,appBaseUrl,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {mailConfigured,sendMail,passwordResetMail} from '../../../../lib/server/mail';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Forgot password: generic response either way (never reveal whether
// the email has an account). Reset link: 1 hour, single-use, hashed.
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(!mailConfigured())
  return json({ok:false,code:'mail_not_configured',
   message:'Email দিয়ে password reset এখনো চালু হয়নি — admin-এর সাথে যোগাযোগ করুন'},503);
 const email=normalizeEmail(data.email);
 if(!isValidEmail(email))
  return json({ok:false,code:'validation',message:'সঠিক email দিন'},422);
 if(rateLimited('forgot:'+clientIp(req)+':'+email,5))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const user=await findUserByEmail(email);
 if(user){
  const token=await createPasswordReset(user.id);
  const link=appBaseUrl(req)+'/reset-password?token='+encodeURIComponent(token);
  await sendMail({to:user.email,...passwordResetMail(user.name,link)});
 }
 return json({ok:true,message:'এই email-এ account থাকলে password reset link পাঠানো হয়েছে — inbox (spam folder-সহ) দেখুন'});
 }catch(e){return databaseErrorResponse(e);}
}
