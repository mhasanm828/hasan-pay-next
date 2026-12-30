// HMAC-signed checkout links. The merchant server signs
// mid|orderId|amount|returnUrl|exp with a signing key derived from
// its secret API key: signingKey = HMAC_SHA256(apiKey,
// 'hasanpay-checkout-signing') hex. Only that derived key is stored
// server-side (it cannot be used as an API key), so a payer editing
// amount/orderId in the checkout URL breaks the signature.
import {createHmac,timingSafeEqual} from 'node:crypto';

export const deriveSigningKey=apiKey=>
 createHmac('sha256',String(apiKey)).update('hasanpay-checkout-signing').digest('hex');

export function checkoutSignature({mid,orderId,amount,returnUrl='',exp},signingKey){
 const payload=[mid,orderId,String(amount),returnUrl||'',String(exp||'')].join('|');
 return createHmac('sha256',String(signingKey)).update(payload).digest('hex');
}
export function verifyCheckoutSignature(params,signingKey,nowSec=Math.floor(Date.now()/1000)){
 if(!signingKey||!params?.sig)return false;
 const exp=Number(params.exp)||0;
 if(exp&&exp<nowSec)return false;
 const expected=checkoutSignature(params,signingKey);
 const a=Buffer.from(expected),b=Buffer.from(String(params.sig).toLowerCase());
 return a.length===b.length&&timingSafeEqual(a,b);
}
