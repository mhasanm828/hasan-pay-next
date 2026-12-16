import {json,databaseSetupResponse} from '../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Payment submission lives at POST /api/checkout/submit (hosted checkout,
// saved as pending for the main website to verify). This endpoint only
// describes the real API — it never simulates a verified payment.
export async function GET(){
 const setup=databaseSetupResponse(); if(setup)return setup;
 return json({ok:true,status:'ok',submit:'POST /api/checkout/submit',
  statusCheck:'GET /api/payments/status?orderId=<orderId>',
  note:'Checkout-এ TrxID জমা হলে payment pending হিসেবে database-এ সেভ হয়; মূল ওয়েবসাইট verify করে confirm করে।'});
}
export async function POST(){
 return json({ok:false,code:'use_checkout_submit',
  message:'পেমেন্ট জমা দিতে POST /api/checkout/submit ব্যবহার করুন'},400);
}
