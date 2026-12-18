import {randomUUID} from 'node:crypto';
import {validateSignup} from '../../../../lib/auth';
import {findUserByEmail,createUser,dbMode} from '../../../../lib/server/store';
import {hashPassword,startSession,rateLimited,clientIp,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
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
 const cookie=await startSession(user.id,true,req);
 return json({ok:true,user,mode:dbMode(),message:'Account তৈরি হয়েছে'},200,{'Set-Cookie':cookie});
 }catch(e){return databaseErrorResponse(e);}
}
