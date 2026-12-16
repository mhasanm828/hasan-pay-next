import {getOptions,replaceOptions,dbMode} from '../../../lib/server/store';
import {currentUser,readJson,json,databaseSetupResponse,databaseErrorResponse} from '../../../lib/server/auth';
import {validateOption,DEFAULT_OPTIONS,isOptionSetup} from '../../../lib/options';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Public read: checkout (any device/customer) sees exactly these options.
export async function GET(){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{return json({ok:true,mode:dbMode(),options:await getOptions()});}
 catch(e){return databaseErrorResponse(e);}
}
// Authenticated write: enable/disable/add/edit/delete applies to everyone.
export async function PUT(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 const {data,error,status}=await readJson(req,2097152);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 const list=Array.isArray(data.options)?data.options:null;
 if(!list||list.length<1||list.length>60)
  return json({ok:false,code:'validation',message:'Option তালিকা ঠিক নেই (১–৬০টি)'},422);
 const clean=[],seen=new Set();
 for(const raw of list){
  const v=validateOption(raw,clean);
  if(!v.ok)return json({ok:false,code:'validation',message:Object.values(v.errors)[0]},422);
  const id=String(raw.id||v.value.id).slice(0,60);
  if(seen.has(id))return json({ok:false,code:'validation',message:'একই option দুইবার আছে'},422);
  seen.add(id);
  const builtIn=DEFAULT_OPTIONS.some(d=>d.id===id);
  clean.push({id,name:v.value.name,category:v.value.category,color:v.value.color,
   initials:v.value.initials,enabled:raw.enabled===true&&isOptionSetup({...v.value,id}),custom:!builtIn,account:v.value.account,instructions:v.value.instructions,qrImage:v.value.qrImage,iconImage:v.value.iconImage,feePercent:v.value.feePercent,feeFixed:v.value.feeFixed});
 }
 const options=await replaceOptions(clean);
 return json({ok:true,mode:dbMode(),options,
  message:'সেভ হয়েছে — সব checkout-এ এখনই কার্যকর'});
 }catch(e){return databaseErrorResponse(e);}
}
