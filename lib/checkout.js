// Checkout integration helpers (Marketing Fest → Hasan Pay → back).
// returnUrl must be https (http only for localhost). If RETURN_URL_HOSTS
// is set on the server, only those hosts are accepted (recommended).
export function parseReturnUrl(v,allowedHosts){
 const raw=String(v||'').trim();
 if(!raw)return {ok:true,value:''};
 let u; try{u=new URL(raw);}catch{return {ok:false,error:'returnUrl ঠিক নেই'};}
 const local=['localhost','127.0.0.1'].includes(u.hostname);
 if(u.protocol!=='https:'&&!(local&&u.protocol==='http:'))
  return {ok:false,error:'returnUrl অবশ্যই https হতে হবে'};
 const hosts=(allowedHosts||'').split(',').map(h=>h.trim().toLowerCase()).filter(Boolean);
 if(hosts.length&&!hosts.includes(u.hostname.toLowerCase()))
  return {ok:false,error:'এই returnUrl অনুমোদিত নয়'};
 return {ok:true,value:u.toString()};
}
export function buildReturnRedirect(returnUrl,{status,orderId,paymentId}){
 const u=new URL(returnUrl);
 u.searchParams.set('status',status);
 u.searchParams.set('orderId',orderId);
 if(paymentId)u.searchParams.set('paymentId',paymentId);
 return u.toString();
}
export const PENDING_MESSAGE='পেমেন্ট জমা হয়েছে। অপেক্ষা করুন — verify করে জানানো হবে।';
