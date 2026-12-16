// Optional signed webhook to the merchant site (e.g. Marketing Fest).
// Set WEBHOOK_URL + WEBHOOK_SECRET in env. Fire-and-forget: a webhook
// failure never blocks the payment flow; the status API is the fallback.
import {createHmac} from 'node:crypto';
export async function sendWebhook(event,payment){
 const url=process.env.WEBHOOK_URL, secret=process.env.WEBHOOK_SECRET;
 if(!url||!secret||!payment)return {sent:false};
 const body=JSON.stringify({event,payment,sentAt:new Date().toISOString()});
 const sig=createHmac('sha256',secret).update(body).digest('hex');
 try{
  const r=await fetch(url,{method:'POST',
   headers:{'Content-Type':'application/json','X-HasanPay-Signature':sig},
   body,signal:AbortSignal.timeout(5000)});
  return {sent:r.ok,status:r.status};
 }catch{return {sent:false};}
}
