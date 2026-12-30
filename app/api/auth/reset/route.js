import {passwordStrength} from '../../../../lib/auth';
import {consumePasswordReset,updatePasswordHash,deleteAllSessions,setEmailVerified} from '../../../../lib/server/store';
import {hashPassword,rateLimited,clientIp,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(rateLimited('reset:'+clientIp(req),10))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 if(!passwordStrength(data.password).ok)
  return json({ok:false,code:'validation',message:'Password কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যাসহ দিন'},422);
 if(data.password!==data.confirm)
  return json({ok:false,code:'validation',message:'দুটি password মিলছে না'},422);
 const userId=await consumePasswordReset(data.token);
 if(!userId)
  return json({ok:false,code:'invalid_token',message:'Reset link-টি মেয়াদোত্তীর্ণ বা আগেই ব্যবহৃত — আবার forgot password থেকে নতুন link নিন'},400);
 await updatePasswordHash(userId,await hashPassword(data.password));
 await deleteAllSessions(userId); // every device must log in again
 await setEmailVerified(userId); // reset link proved email ownership
 return json({ok:true,message:'Password বদলে গেছে — নতুন password দিয়ে login করুন'});
 }catch(e){return databaseErrorResponse(e);}
}
