import {findPaymentById,findPaymentByOrder,findUserByMerchantId,dbMode} from '../../../../lib/server/store';
import {json,rateLimited,clientIp,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Main website polls this to confirm a registration after verifying.
// GET /api/payments/status?orderId=REG-123  (or ?paymentId=...)
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 if(rateLimited('status:'+clientIp(req),60,60e3))
  return json({ok:false,code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন'},429);
 const u=new URL(req.url);
 const paymentId=u.searchParams.get('paymentId');
 const orderId=u.searchParams.get('orderId');
 if(!paymentId&&!orderId)
  return json({ok:false,code:'missing_param',message:'orderId অথবা paymentId দিন'},422);
 const mid=u.searchParams.get('mid')||u.searchParams.get('merchantId')||'';
 let userId;
 if(mid){
  const merchant=await findUserByMerchantId(mid);
  if(!merchant)return json({ok:false,code:'merchant_not_found',message:'এই Merchant ID-তে কোনো account পাওয়া যায়নি'},404);
  userId=merchant.id;
 }
 const p=paymentId?await findPaymentById(paymentId,userId):await findPaymentByOrder(orderId,userId);
 if(!p)return json({ok:false,code:'not_found',status:'not_found',message:'পেমেন্ট পাওয়া যায়নি'},404);
 return json({ok:true,mode:dbMode(),status:p.status,payment:{
  id:p.id,orderId:p.orderId,amount:p.amount,fee:p.fee,total:p.total,
  method:p.method,trxid:p.trxid,status:p.status,
  createdAt:p.createdAt,updatedAt:p.updatedAt}}); // no customer name/phone: public endpoint
 }catch(e){return databaseErrorResponse(e);}
}
