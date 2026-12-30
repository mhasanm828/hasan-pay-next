import {randomBytes} from 'node:crypto';
import {parseAmount,parseOrderId} from '../../../lib/payments';
import {parseReturnUrl} from '../../../lib/checkout';
import {createOrder,dbMode} from '../../../lib/server/store';
import {merchantFromApiKey,rateLimited,clientIp,readJson,json,appBaseUrl,databaseSetupResponse,databaseErrorResponse} from '../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Server-to-server order creation (Bearer API key). The amount is
// stored server-side; the returned checkoutUrl cannot be tampered
// with — submit checks the stored amount, like payment links.
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const merchant=await merchantFromApiKey(req);
 if(!merchant)
  return json({ok:false,code:'unauthorized',message:'সঠিক API key লাগবে — Authorization: Bearer hp_live_...'},401);
 if((merchant.status||'approved')!=='approved')
  return json({ok:false,code:'merchant_not_approved',message:'Merchant account এখনো approved নয় — checkout live হবে না'},403);
 if(rateLimited('orders:'+merchant.id+':'+clientIp(req),60,60e3))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে'},429);
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 const a=parseAmount(data.amount);
 if(!a.ok)return json({ok:false,code:'invalid_amount',message:a.error},422);
 const orderId=parseOrderId(data.orderId)||
  ('ORD-'+randomBytes(9).toString('hex').toUpperCase());
 const hosts=[merchant.return_url_hosts||'',
  ].join(',');
 const ret=parseReturnUrl(data.returnUrl,hosts);
 if(!ret.ok)return json({ok:false,code:'invalid_return_url',message:ret.error},422);
 const {order,created,conflict}=await createOrder(merchant.id,{
  orderId,amount:a.value,returnUrl:ret.value,
  customerName:String(data.customerName||'').trim().slice(0,80),
  customerPhone:String(data.customerPhone||'').trim().slice(0,20),
  customerEmail:String(data.customerEmail||'').trim().slice(0,120)});
 if(conflict)
  return json({ok:false,code:'order_conflict',message:'এই orderId আগেই অন্য amount দিয়ে তৈরি হয়েছে'},409);
 const qs=new URLSearchParams({amount:String(order.amount),orderId:order.orderId,
  mid:merchant.merchant_id});
 if(order.returnUrl)qs.set('returnUrl',order.returnUrl);
 return json({ok:true,mode:dbMode(),created,order,
  checkoutUrl:appBaseUrl(req)+'/checkout?'+qs.toString()},
  created?201:200);
 }catch(e){return databaseErrorResponse(e);}
}
