import {findPaymentById,setPaymentStatus,deletePayment,dbMode} from '../../../../../lib/server/store';
import {currentUser,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../../lib/server/auth';
import {sendWebhook} from '../../../../../lib/server/webhook';
import {validateVerification} from '../../../../../lib/payments';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// OPTIONAL status marking. Verification/confirmation is the main
// website's job; this only lets the admin label a payment here.
export async function PATCH(req,{params}){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 const next={verify:'verified',reject:'rejected',pending:'pending'}[data.action];
 if(!next)return json({ok:false,code:'invalid_action',message:'action হবে verify / reject / pending'},422);
 const {id}=await params;
 const existing=await findPaymentById(id,user.id); // own payments only
 if(!existing)
  return json({ok:false,code:'not_found',message:'পেমেন্ট পাওয়া যায়নি'},404);
 if(next==='verified'){
  // Amount + method must be confirmed against the MFS statement.
  const v=validateVerification(existing,data);
  if(!v.ok)return json({ok:false,code:'verify_mismatch',message:v.error},422);
 }
 const payment=await setPaymentStatus(id,next,user.email,String(data.note||'').slice(0,200),user.id);
 await sendWebhook('payment.'+next,payment,user.id);
 return json({ok:true,mode:dbMode(),payment,
  message:next==='verified'?'Verified হিসেবে চিহ্নিত হয়েছে':next==='rejected'?'Rejected হিসেবে চিহ্নিত হয়েছে':'Pending করা হয়েছে'});
 }catch(e){return databaseErrorResponse(e);}
}

export async function DELETE(req,{params}){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  const {id}=await params;
  const gone=await deletePayment(user.id,id); // own payments only
  if(!gone)return json({ok:false,code:'not_found',message:'পেমেন্ট পাওয়া যায়নি'},404);
  return json({ok:true,message:'Transaction মুছে গেছে'});
 }catch(e){return databaseErrorResponse(e);}
}
