import {randomUUID} from 'node:crypto';
import {validatePayment} from '../../../../lib/payments';
import {parseReturnUrl,buildReturnRedirect,PENDING_MESSAGE} from '../../../../lib/checkout';
import {getOptions,createPayment,findPaymentByTrxId,findUserByMerchantId,findLinkByOrder,dbMode} from '../../../../lib/server/store';
import {normalizeMerchantId} from '../../../../lib/merchant';
import {rateLimited,clientIp,readJson,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {sendWebhook} from '../../../../lib/server/webhook';
import {computeFee} from '../../../../lib/options';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Hosted-checkout submit (PipraPay model): save the payment as PENDING,
// then send the customer back to the main website (returnUrl). The main
// site verifies and confirms the registration itself.
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(rateLimited('submit:'+clientIp(req),20))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const v=validatePayment(data);
 if(!v.ok)return json({ok:false,code:v.code,message:v.error},v.status);
 const ret=parseReturnUrl(data.returnUrl,process.env.RETURN_URL_HOSTS);
 if(!ret.ok)return json({ok:false,code:'invalid_return_url',message:ret.error},422);
 // Merchant is mandatory: options, fee and the saved payment all belong
 // to this merchant only.
 const rawMid=data.mid||data.merchantId||'';
 if(!rawMid)return json({ok:false,code:'merchant_id_required',
  message:'Merchant ID লাগবে — মূল ওয়েবসাইটের link-এ ?mid=HP-XXXXXXXXXX থাকতে হবে'},422);
 const mid=normalizeMerchantId(rawMid);
 if(!mid)return json({ok:false,code:'invalid_merchant_id',
  message:'Merchant ID ঠিক নেই — সঠিক HP-XXXXXXXXXX ID লাগবে'},422);
 const merchant=await findUserByMerchantId(mid);
 if(!merchant)return json({ok:false,code:'merchant_not_found',
  message:'এই Merchant ID-তে কোনো account পাওয়া যায়নি'},404);
 const options=await getOptions(merchant.id);
 const method=options.find(o=>o.enabled&&(o.account||o.qrImage)&&o.name.toLowerCase()===v.method.toLowerCase());
 if(!method)return json({ok:false,code:'method_disabled',message:'এই পেমেন্ট option এখন চালু নেই'},422);
 if(!method.account&&!method.qrImage)
  return json({ok:false,code:'method_not_configured',message:'এই option-এর পেমেন্ট নম্বর/QR এখনো সেট করা হয়নি — Admin Panel থেকে বসান'},422);
 // Payment-link orders carry a merchant-set amount: the payer cannot
 // lower it by editing the checkout URL.
 const link=await findLinkByOrder(merchant.id,v.orderId);
 if(link&&link.amount!==v.amount)
  return json({ok:false,code:'amount_mismatch',message:'এই payment link-এর amount ঠিক নেই — মূল link থেকে আবার চেষ্টা করুন'},422);
 if(await findPaymentByTrxId(v.trxid))
  return json({ok:false,code:'duplicate_trxid',message:'এই TrxID আগেই জমা হয়েছে'},409);
 const calc=computeFee(v.amount,method); // fee from admin settings, never client
 const payment=await createPayment({id:randomUUID(),userId:merchant.id,orderId:v.orderId,
  amount:calc.amount,fee:calc.fee,total:calc.total,method:method.name,trxid:v.trxid,returnUrl:ret.value,
  customerName:String(data.customerName||'').trim().slice(0,80),
  customerPhone:String(data.customerPhone||'').trim().slice(0,20),
  customerEmail:String(data.customerEmail||'').trim().slice(0,120)});
 await sendWebhook('payment.pending',payment);
 return json({ok:true,status:'pending',mode:dbMode(),merchantId:mid,payment,
  message:PENDING_MESSAGE,
  redirectUrl:ret.value?buildReturnRedirect(ret.value,
   {status:'pending',orderId:payment.orderId,paymentId:payment.id}):null});
 }catch(e){
  if(e?.code==='23505')return json({ok:false,code:'duplicate_trxid',message:'এই TrxID আগেই জমা হয়েছে'},409);
  return databaseErrorResponse(e);}
}
