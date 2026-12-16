import {getSettings,saveSettings,dbMode} from '../../../lib/server/store';
import {currentUser,readJson,json,databaseSetupResponse,databaseErrorResponse} from '../../../lib/server/auth';
import {parseReturnUrl} from '../../../lib/checkout';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{return json({ok:true,mode:dbMode(),settings:await getSettings()});}
 catch(e){return databaseErrorResponse(e);}
}
export async function PUT(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(data.defaultReturnUrl){
  const r=parseReturnUrl(data.defaultReturnUrl,process.env.RETURN_URL_HOSTS);
  if(!r.ok)return json({ok:false,code:'invalid_return_url',message:r.error},422);
 }
 if(data.supportEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.supportEmail))
  return json({ok:false,code:'validation',message:'সঠিক support email দিন'},422);
 const settings=await saveSettings(data);
 return json({ok:true,mode:dbMode(),settings,message:'Settings সেভ হয়েছে — checkout-এ এখনই কার্যকর'});
 }catch(e){return databaseErrorResponse(e);}
}
