import {getSettings,saveSettings,dbMode} from '../../../lib/server/store';
import {currentUser,merchantForRequest,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../lib/server/auth';
import {parseReturnUrl} from '../../../lib/checkout';
import {validImage} from '../../../lib/options';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Per merchant, same rule as /api/options: ?mid=HP-... for checkout,
// own settings when logged in without a mid, else 422.
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const m=await merchantForRequest(req);
  if(!m.ok)return json({ok:false,code:m.code,message:m.message},m.status);
  return json({ok:true,mode:dbMode(),merchantId:m.merchantId,
   merchant:{merchantId:m.merchantId,business:m.business},
   settings:await getSettings(m.userId)});
 }catch(e){return databaseErrorResponse(e);}
}
export async function PUT(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 const {data,error,status}=await readJson(req,2097152);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(data.defaultReturnUrl){
  const r=parseReturnUrl(data.defaultReturnUrl,process.env.RETURN_URL_HOSTS);
  if(!r.ok)return json({ok:false,code:'invalid_return_url',message:r.error},422);
 }
 if('merchantName' in data&&String(data.merchantName||'').trim().length<2)
  return json({ok:false,code:'validation',message:'ব্যবসা / ওয়েবসাইটের নাম কমপক্ষে ২ অক্ষর হতে হবে — এই নামই checkout-এ দেখাবে'},422);
 if(data.supportEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.supportEmail))
  return json({ok:false,code:'validation',message:'সঠিক support email দিন'},422);
 if(data.merchantLogo&&!validImage(data.merchantLogo))
  return json({ok:false,code:'validation',message:'Merchant logo ছবি ঠিক নেই — PNG/JPG upload করুন'},422);
 const settings=await saveSettings(user.id,data);
 return json({ok:true,mode:dbMode(),settings,message:'Settings সেভ হয়েছে — আপনার checkout-এ এখনই কার্যকর'});
 }catch(e){return databaseErrorResponse(e);}
}
