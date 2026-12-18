import {listLinks,createLink} from '../../../../lib/server/store';
import {currentUser,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {validateLinkInput,linkOrderId,checkoutPath} from '../../../../lib/links';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  return json({ok:true,links:await listLinks(user.id)});
 }catch(e){return databaseErrorResponse(e);}
}
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  const {data,error,status}=await readJson(req);
  if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
  const v=validateLinkInput(data);
  if(!v.ok)return json({ok:false,code:'validation',message:v.error},422);
  const orderId=linkOrderId();
  const url=checkoutPath({amount:v.value.amount,orderId,merchantId:user.merchantId});
  const link=await createLink(user.id,{...v.value,orderId,url});
  return json({ok:true,link,message:'Payment link তৈরি হয়ে database-এ সেভ হয়েছে'},201);
 }catch(e){return databaseErrorResponse(e);}
}
