import {randomUUID} from 'node:crypto';
import {validatePayment} from '../../../../lib/payments';
import {parseReturnUrl,buildReturnRedirect,PENDING_MESSAGE} from '../../../../lib/checkout';
import {getOptions,getSettings,createPayment,findPaymentByTrxId,findUserByMerchantId,findLinkByOrder,findOrder,dbMode} from '../../../../lib/server/store';
import {normalizeMerchantId} from '../../../../lib/merchant';
import {rateLimited,clientIp,readJson,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {sendWebhook} from '../../../../lib/server/webhook';
import {verifyCheckoutSignature} from '../../../../lib/server/signing';
import {computeFee} from '../../../../lib/options';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Hosted-checkout submit (PipraPay model): save the payment as PENDING,
// then send the customer back to the main website (returnUrl).
//
// Amount integrity, in order:
//  1. payment-link order  -> merchant-set amount must match
//  2. API-created order   -> server-stored amount must match
//  3. HMAC-signed link    -> signature over mid|orderId|amount|
//                            returnUrl|exp must verify
//  4. unsigned legacy     -> only if the merchant still allows it
//                            (Admin → Settings → Security; pre-v2.10
//                            merchants keep it on until they migrate)
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(rateLimited('submit:'+clientIp(req),20))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const v=validatePayment(data);
 if(!v.ok)return json({ok:false,code:v.code,message:v.error},v.status);
 const rawMid=data.mid||data.merchantId||'';
 if(!rawMid)return json({ok:false,code:'merchant_id_required',
  message:'Merchant ID লাগবে — মূল ওয়েবসাইটের link-এ ?mid=HP-XXXXXXXXXX থাকতে হবে'},422);
 const mid=normalizeMerchantId(rawMid);
 if(!mid)return json({ok:false,code:'invalid_merchant_id',
  message:'Merchant ID ঠিক নেই — সঠিক HP-XXXXXXXXXX ID লাগবে'},422);
 const merchant=await findUserByMerchantId(mid);
 if(!merchant)return json({ok:false,code:'merchant_not_found',
  message:'এই Merchant ID-তে কোনো account পাওয়া যায়নি'},404);
 if((merchant.status||'approved')!=='approved')
  return json({ok:false,code:'merchant_not_approved',
   message:'এই merchant-এর checkout এখনো live হয়নি — মূল ওয়েবসাইটের সাথে যোগাযোগ করুন'},403);
 // returnUrl allowlist is per merchant (Settings → Security); the
 // merchant's default return host is always allowed. The legacy env
 // list applies only until the merchant sets his own hosts.
 const settings=await getSettings(merchant.id);
 let hosts=merchant.return_url_hosts||'';
 if(!hosts&&settings.defaultReturnUrl){
  try{hosts=new URL(settings.defaultReturnUrl).hostname;}catch{}
 }
 if(!hosts)hosts=process.env.RETURN_URL_HOSTS||'';
 const ret=parseReturnUrl(data.returnUrl,hosts);
 if(!ret.ok)return json({ok:false,code:'invalid_return_url',message:ret.error},422);
 const options=await getOptions(merchant.id);
 const method=options.find(o=>o.enabled&&(o.account||o.qrImage)&&o.name.toLowerCase()===v.method.toLowerCase());
 if(!method)return json({ok:false,code:'method_disabled',message:'এই পেমেন্ট option এখন চালু নেই'},422);

 const link=await findLinkByOrder(merchant.id,v.orderId);
 const order=link?null:await findOrder(merchant.id,v.orderId);
 let returnUrl=ret.value;
 if(link){
  if(link.amount!==v.amount)
   return json({ok:false,code:'amount_mismatch',message:'এই payment link-এর amount ঠিক নেই — মূল link থেকে আবার চেষ্টা করুন'},422);
 }else if(order){
  if(order.amount!==v.amount)
   return json({ok:false,code:'amount_mismatch',message:'Order-এর amount ঠিক নেই — মূল ওয়েবসাইট থেকে আবার চেষ্টা করুন'},422);
  if(order.returnUrl)returnUrl=order.returnUrl;
 }else if(data.sig){
  const ok=verifyCheckoutSignature(
   {mid,orderId:v.orderId,amount:v.amount,returnUrl:ret.value,
    exp:data.exp,sig:data.sig},merchant.signing_key);
  if(!ok)return json({ok:false,code:'bad_signature',
   message:'Payment link-টি যাচাই হয়নি (amount/order বদলানো হয়েছে বা link-এর মেয়াদ শেষ) — মূল ওয়েবসাইট থেকে আবার আসুন'},403);
 }else if(!merchant.allow_unsigned_checkout){
  return json({ok:false,code:'unsigned_checkout_disabled',
   message:'এই merchant signed checkout ব্যবহার করে — মূল ওয়েবসাইটের সঠিক link থেকে আসুন'},403);
 }
 if(await findPaymentByTrxId(v.trxid,merchant.id))
  return json({ok:false,code:'duplicate_trxid',message:'এই TrxID আগেই জমা হয়েছে'},409);
 const calc=computeFee(v.amount,method); // fee from admin settings, never client
 const payment=await createPayment({id:randomUUID(),userId:merchant.id,orderId:v.orderId,
  amount:calc.amount,fee:calc.fee,total:calc.total,method:method.name,trxid:v.trxid,returnUrl,
  customerName:String(data.customerName||'').trim().slice(0,80),
  customerPhone:String(data.customerPhone||'').trim().slice(0,20),
  customerEmail:String(data.customerEmail||'').trim().slice(0,120)});
 await sendWebhook('payment.pending',payment,merchant.id);
 return json({ok:true,status:'pending',mode:dbMode(),merchantId:mid,payment,
  message:PENDING_MESSAGE,
  redirectUrl:returnUrl?buildReturnRedirect(returnUrl,
   {status:'pending',orderId:payment.orderId,paymentId:payment.id}):null});
 }catch(e){
  if(e?.code==='23505')return json({ok:false,code:'duplicate_trxid',message:'এই TrxID আগেই জমা হয়েছে'},409);
  return databaseErrorResponse(e);}
}
