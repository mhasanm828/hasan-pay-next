import {validateLogin} from '../../../../lib/auth';
import {findUserByEmail,publicUser,dbMode} from '../../../../lib/server/store';
import {verifyPassword,startSession,rateLimited,clientIp,readJson,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 const v=validateLogin(data);
 if(!v.ok)return json({ok:false,code:'validation',errors:v.errors,message:'Email ও password দিন'},422);
 if(rateLimited('login:'+clientIp(req)+':'+v.value.email,10))
  return json({ok:false,code:'rate_limited',message:'অনেকবার ভুল চেষ্টা — ১৫ মিনিট পরে আবার চেষ্টা করুন'},429);
 const row=await findUserByEmail(v.value.email);
 if(!row)return json({ok:false,code:'account_not_found',message:'এই email-এ account নেই — আগে Sign Up করুন'},401);
 const ok=await verifyPassword(data.password,row.password_hash||row.passwordHash);
 if(!ok)return json({ok:false,code:'invalid_credentials',message:'Password ভুল — আবার চেষ্টা করুন'},401);
 const cookie=await startSession(row.id,!!data.remember,req);
 return json({ok:true,user:publicUser(row),mode:dbMode(),message:'লগইন সফল'},200,{'Set-Cookie':cookie});
 }catch(e){return databaseErrorResponse(e);}
}
