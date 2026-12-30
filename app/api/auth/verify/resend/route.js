import {createEmailVerification,findUserByEmail} from '../../../../../lib/server/store';
import {currentUser,rateLimited,clientIp,json,csrfBlocked,appBaseUrl,databaseSetupResponse,databaseErrorResponse} from '../../../../../lib/server/auth';
import {mailConfigured,sendMail,emailVerifyMail} from '../../../../../lib/server/mail';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Logged-in merchant resends his own verification email.
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 if(user.emailVerified)return json({ok:true,message:'Email আগেই verify করা আছে'});
 if(!mailConfigured())
  return json({ok:false,code:'mail_not_configured',message:'Email পাঠানো এখনো চালু হয়নি (Resend সেটআপ বাকি)'},503);
 if(rateLimited('verify-resend:'+user.id,5,3600e3))
  return json({ok:false,code:'rate_limited',message:'অনেকবার পাঠানো হয়েছে — এক ঘণ্টা পরে আবার চেষ্টা করুন'},429);
 const row=await findUserByEmail(user.email);
 const token=await createEmailVerification(user.id);
 const link=appBaseUrl(req)+'/verify-email?token='+encodeURIComponent(token);
 const r=await sendMail({to:user.email,...emailVerifyMail(row?.name||user.name,link)});
 if(!r.sent)return json({ok:false,code:'mail_failed',message:'Email পাঠানো যায়নি — পরে আবার চেষ্টা করুন'},502);
 return json({ok:true,message:'Verification email পাঠানো হয়েছে — inbox (spam folder-সহ) দেখুন'});
 }catch(e){return databaseErrorResponse(e);}
}
