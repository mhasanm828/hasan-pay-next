import {rotateApiKey,dbMode} from '../../../../lib/server/store';
import {currentUser,rateLimited,clientIp,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Generate/regenerate the logged-in merchant's secret API key
// (hp_live_...). The plain key is returned ONCE here; only its SHA-256
// hash is stored, so it can never be shown again — regenerating
// immediately invalidates the previous key.
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  if(rateLimited('apikey:'+user.id+':'+clientIp(req),10))
   return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
  const r=await rotateApiKey(user.id);
  if(!r)return json({ok:false,code:'not_found',message:'Account পাওয়া যায়নি'},404);
  return json({ok:true,mode:dbMode(),merchantId:r.merchantId,apiKey:r.apiKey,
   signingKey:r.signingKey,
   message:'API key তৈরি হয়েছে — এখনই copy করে নিরাপদ জায়গায় রাখুন, এটি আর দেখানো হবে না'});
 }catch(e){return databaseErrorResponse(e);}
}
