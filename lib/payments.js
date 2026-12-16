// Shared, pure validation for the TEST-MODE payment flow. No real money moves.
export const METHODS=['bKash','Nagad','Rocket','Upay'];
export const MIN_AMOUNT=1, MAX_AMOUNT=500000;
export function parseAmount(v){
  const n=typeof v==='number'?v:Number(String(v??'').replace(/,/g,'').trim());
  if(!Number.isFinite(n)||!Number.isInteger(n)) return {ok:false,error:'Amount পূর্ণ সংখ্যা হতে হবে'};
  if(n<MIN_AMOUNT||n>MAX_AMOUNT) return {ok:false,error:`Amount ৳${MIN_AMOUNT}–৳${MAX_AMOUNT.toLocaleString()} এর মধ্যে হতে হবে`};
  return {ok:true,value:n};
}
export function parseTrxId(v){
  const t=String(v??'').toUpperCase().trim();
  if(!/^[A-Z0-9]{8,16}$/.test(t)) return {ok:false,error:'TrxID 8–16 অক্ষর/সংখ্যা হতে হবে (যেমন DEMO1234)'};
  return {ok:true,value:t};
}
export function isTestTrxId(t){return t==='DEMO1234'||t.startsWith('TEST');}
export function parseOrderId(v){
  const o=String(v??'DEMO-ORDER').trim().slice(0,40);
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(o)?o:'DEMO-ORDER';
}
export function validatePayment(body){
  if(!body||typeof body!=='object'||Array.isArray(body)) return {ok:false,status:400,code:'invalid_body',error:'Invalid request body'};
  const a=parseAmount(body.amount); if(!a.ok) return {ok:false,status:400,code:'invalid_amount',error:a.error};
  const method=String(body.method||'').trim().replace(/\s+/g,' ');
  if(method.length<2||method.length>40||/[<>]/.test(method)) return {ok:false,status:400,code:'invalid_method',error:'পেমেন্ট মেথড বেছে নিন'};
  const t=parseTrxId(body.trxid); if(!t.ok) return {ok:false,status:400,code:'invalid_trxid',error:t.error};
  return {ok:true,amount:a.value,method,trxid:t.value,orderId:parseOrderId(body.orderId)};
}
export function isValidHttpsUrl(v){try{const u=new URL(v);return u.protocol==='https:'&&!!u.hostname;}catch{return false;}}
export const formatBDT=n=>'৳'+Number(n||0).toLocaleString('en-IN');
