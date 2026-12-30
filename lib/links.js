// Payment link input validation (shared client/server).
export function validateLinkInput(f={}){
 const name=String(f.name||'').trim().replace(/\s+/g,' ');
 const amount=Math.round(Number(f.amount));
 if(name.length<2||name.length>60)return {ok:false,error:'লিংকের নাম ২–৬০ অক্ষর হতে হবে'};
 if(!Number.isFinite(amount)||amount<1||amount>500000)return {ok:false,error:'Amount ৳১–৳৫,০০,০০০ হতে হবে'};
 return {ok:true,value:{name,amount}};
}
// Random, unguessable order id (the old LINK-<timestamp> could be
// enumerated to read other payments via the status API).
export function linkOrderId(){
 const b=new Uint8Array(9);
 globalThis.crypto.getRandomValues(b);
 return 'LINK-'+[...b].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
}
// No merchant name in the link: checkout reads the merchant's current
// Settings (name/logo/support) by mid on every load, so a Settings
// rename reaches even links created before the rename. (Old links that
// still carry &merchant=Old+Name keep working — checkout ignores that
// snapshot whenever Settings has a name.)
export function checkoutPath({amount,orderId,merchantId}){
 const qs=new URLSearchParams({amount:String(amount),orderId,mid:merchantId||''});
 return '/checkout?'+qs.toString();
}
