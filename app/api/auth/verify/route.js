import {consumeEmailVerification,setEmailVerified} from '../../../../lib/server/store';
import {rateLimited,clientIp,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(rateLimited('verify:'+clientIp(req),20))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const userId=await consumeEmailVerification(data.token);
 if(!userId)
  return json({ok:false,code:'invalid_token',message:'Verification link-টি মেয়াদোত্তীর্ণ বা আগেই ব্যবহৃত — login করে admin panel থেকে আবার পাঠান'},400);
 await setEmailVerified(userId);
 return json({ok:true,message:'Email verify হয়ে গেছে — এখন login করুন'});
 }catch(e){return databaseErrorResponse(e);}
}
