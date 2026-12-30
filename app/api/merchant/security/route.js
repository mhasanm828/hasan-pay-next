import {getMerchantSecurity,saveMerchantSecurity,dbMode} from '../../../../lib/server/store';
import {currentUser,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {isValidHttpsUrl} from '../../../../lib/payments';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Own per-merchant security settings: webhook URL/secret (secret is
// write-only), returnUrl host allowlist, legacy unsigned checkout.
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 return json({ok:true,mode:dbMode(),security:await getMerchantSecurity(user.id)});
 }catch(e){return databaseErrorResponse(e);}
}
export async function PUT(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(data.webhookUrl&&!isValidHttpsUrl(data.webhookUrl)&&
    !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(data.webhookUrl))
  return json({ok:false,code:'validation',message:'Webhook URL অবশ্যই https হতে হবে'},422);
 if(typeof data.returnUrlHosts==='string'&&data.returnUrlHosts.trim()){
  const hosts=data.returnUrlHosts.split(',').map(h=>h.trim()).filter(Boolean);
  if(hosts.some(h=>!/^[a-z0-9.-]+(:\d+)?$/i.test(h)))
   return json({ok:false,code:'validation',message:'Return host শুধু domain লিখুন (যেমন: example.com, shop.example.com)'},422);
 }
 const security=await saveMerchantSecurity(user.id,data);
 return json({ok:true,mode:dbMode(),security,message:'Security settings সেভ হয়েছে'});
 }catch(e){return databaseErrorResponse(e);}
}
