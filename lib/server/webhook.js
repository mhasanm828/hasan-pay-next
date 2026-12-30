// Signed webhook to the merchant's own site. Per-merchant URL+secret
// (Admin → Settings → Security); the legacy global WEBHOOK_URL env is
// only a fallback for the oldest merchant (see merchantWebhookTarget
// in store.js) so another merchant's customer data never leaks there.
// Fire-and-forget: a webhook failure never blocks the payment flow.
import {createHmac} from 'node:crypto';
import {merchantWebhookTarget} from './store.js';

export async function sendWebhook(event,payment,userId){
 if(!payment)return {sent:false};
 const target=await merchantWebhookTarget(userId).catch(()=>null);
 if(!target)return {sent:false,reason:'no_webhook_configured'};
 const body=JSON.stringify({event,payment,sentAt:new Date().toISOString()});
 const sig=createHmac('sha256',target.secret).update(body).digest('hex');
 try{
  const r=await fetch(target.url,{method:'POST',
   headers:{'Content-Type':'application/json','X-HasanPay-Signature':sig},
   body,signal:AbortSignal.timeout(5000)});
  return {sent:r.ok,status:r.status};
 }catch{return {sent:false};}
}
