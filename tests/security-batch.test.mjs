import test from 'node:test'; import assert from 'node:assert/strict';
import {generateKeyPairSync,createSign} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {deriveSigningKey,checkoutSignature,verifyCheckoutSignature} from '../lib/server/signing.js';
import {verifyIdTokenWithJwks,googleConfigured} from '../lib/server/google.js';
import {mailConfigured,passwordResetMail} from '../lib/server/mail.js';
import {validateVerification} from '../lib/payments.js';
import {linkOrderId} from '../lib/links.js';

const read=p=>readFile(new URL(p,import.meta.url),'utf8');

test('signed checkout: tampered amount/order fails, expiry enforced',()=>{
 const key=deriveSigningKey('hp_live_testkey');
 const params={mid:'HP-ABCDEF1234',orderId:'REG-1',amount:999,
  returnUrl:'https://fest.example/return',exp:2000000000};
 const sig=checkoutSignature(params,key);
 assert.equal(verifyCheckoutSignature({...params,sig},key,1900000000),true);
 assert.equal(verifyCheckoutSignature({...params,amount:1,sig},key,1900000000),false);
 assert.equal(verifyCheckoutSignature({...params,orderId:'REG-2',sig},key,1900000000),false);
 assert.equal(verifyCheckoutSignature({...params,sig},key,2100000000),false);
 assert.equal(verifyCheckoutSignature({...params,sig:''},key),false);
 assert.notEqual(deriveSigningKey('hp_live_other'),key);
});

test('google id_token: signature/iss/aud/exp/email_verified verified',()=>{
 const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...publicKey.export({format:'jwk'}),kid:'test-kid',alg:'RS256',use:'sig'};
 const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 const make=claims=>{
  const head=b64({alg:'RS256',kid:'test-kid'}),body=b64(claims);
  const sig=createSign('RSA-SHA256').update(head+'.'+body).sign(privateKey,'base64url');
  return head+'.'+body+'.'+sig;};
 const now=Math.floor(Date.now()/1000);
 const good={iss:'https://accounts.google.com',aud:'client-1',exp:now+600,
  sub:'123',email:'a@example.com',email_verified:true};
 const claims=verifyIdTokenWithJwks(make(good),{keys:[jwk]},{audience:'client-1'});
 assert.equal(claims.email,'a@example.com');
 assert.throws(()=>verifyIdTokenWithJwks(make({...good,aud:'other'}),{keys:[jwk]},{audience:'client-1'}),/bad_aud/);
 assert.throws(()=>verifyIdTokenWithJwks(make({...good,exp:now-10}),{keys:[jwk]},{audience:'client-1'}),/expired/);
 assert.throws(()=>verifyIdTokenWithJwks(make({...good,email_verified:false}),{keys:[jwk]},{audience:'client-1'}),/email_not_verified/);
 assert.throws(()=>verifyIdTokenWithJwks(make({...good,iss:'https://evil.example'}),{keys:[jwk]},{audience:'client-1'}),/bad_iss/);
 const tampered=make(good).split('.'); tampered[1]=b64({...good,email:'evil@example.com'});
 assert.throws(()=>verifyIdTokenWithJwks(tampered.join('.'),{keys:[jwk]},{audience:'client-1'}),/bad_signature/);
});

test('env-gated features stay off without env (no crash)',()=>{
 const saved={...process.env};
 delete process.env.RESEND_API_KEY; delete process.env.EMAIL_FROM;
 delete process.env.GOOGLE_CLIENT_ID; delete process.env.GOOGLE_CLIENT_SECRET;
 assert.equal(mailConfigured(),false);
 assert.equal(googleConfigured(),false);
 process.env.RESEND_API_KEY='x'; process.env.EMAIL_FROM='a@b.example';
 assert.equal(mailConfigured(),true);
 Object.assign(process.env,saved);
 const mail=passwordResetMail('Hasan','https://hasan-pay.vercel.app/reset-password?token=abc');
 assert.match(mail.html,/reset-password\?token=abc/);
});

test('verify requires statement amount + method match',()=>{
 const pay={amount:999,fee:15,total:1014,method:'bKash'};
 assert.equal(validateVerification(pay,{confirmedAmount:1014,confirmedMethod:'bKash'}).ok,true);
 assert.equal(validateVerification(pay,{confirmedAmount:999,confirmedMethod:'bKash'}).ok,false);
 assert.equal(validateVerification(pay,{confirmedAmount:1014,confirmedMethod:'Nagad'}).ok,false);
 assert.equal(validateVerification(pay,{}).ok,false);
});

test('payment-link orderId is random, not timestamp',()=>{
 const a=linkOrderId(),b=linkOrderId();
 assert.match(a,/^LINK-[0-9A-F]{18}$/);
 assert.notEqual(a,b);
});

test('batch wiring: schema additive, per-merchant webhook, approval, branding',async()=>{
 const store=await read('../lib/server/store.js');
 for(const col of ['email_verified_at','google_sub','status','webhook_url',
  'return_url_hosts','allow_unsigned_checkout','signing_key'])
  assert.match(store,new RegExp('ADD COLUMN IF NOT EXISTS '+col));
 assert.match(store,/CREATE TABLE IF NOT EXISTS password_resets/);
 assert.match(store,/CREATE TABLE IF NOT EXISTS email_verifications/);
 assert.match(store,/CREATE TABLE IF NOT EXISTS orders/);
 assert.match(store,/payments_user_trxid_key/); // TrxID per merchant
 assert.match(store,/UPDATE users SET allow_unsigned_checkout=TRUE/); // legacy migration
 assert.match(store,/brandColor/); assert.match(store,/hidePoweredBy/);
 const webhook=await read('../lib/server/webhook.js');
 assert.match(webhook,/merchantWebhookTarget/);
 const submit=await read('../app/api/checkout/submit/route.js');
 assert.match(submit,/verifyCheckoutSignature/);
 assert.match(submit,/findOrder/);
 assert.match(submit,/merchant_not_approved/);
 assert.match(submit,/findPaymentByTrxId\(v\.trxid,merchant\.id\)/);
 const status=await read('../app/api/payments/status/route.js');
 assert.match(status,/merchantFromApiKey/);
 const options=await read('../app/api/options/route.js');
 assert.match(options,/m\.public\?all\.filter/); // disabled options never public
 const callback=await read('../app/api/auth/google/callback/route.js');
 assert.match(callback,/google_link_required/); // no auto-link unverified
 const checkout=await read('../app/checkout/page.js');
 assert.match(checkout,/hidePoweredBy/);
 assert.match(checkout,/brand\.color/);
 const admin=await read('../app/admin/page.js');
 assert.match(admin,/Merchants \(Admin\)/);
 assert.match(admin,/sec-unsigned/);
});
