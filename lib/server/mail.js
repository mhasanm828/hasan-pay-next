// Transactional email via Resend (https://resend.com).
// Env-gated: without RESEND_API_KEY + EMAIL_FROM the feature is simply
// off — callers check mailConfigured() and show a clear notice instead
// of crashing. The API key lives only in env, never in code/chat.
export const mailConfigured=()=>!!(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);

export async function sendMail({to,subject,html,text}){
 if(!mailConfigured())return {sent:false,reason:'mail_not_configured'};
 try{
  const r=await fetch('https://api.resend.com/emails',{
   method:'POST',
   headers:{'Content-Type':'application/json',
    Authorization:'Bearer '+process.env.RESEND_API_KEY},
   body:JSON.stringify({from:process.env.EMAIL_FROM,to:[to],subject,html,text}),
   signal:AbortSignal.timeout(8000)});
  if(!r.ok){console.error('Resend mail failed',r.status);return {sent:false,reason:'provider_error',status:r.status};}
  return {sent:true};
 }catch(e){console.error('Resend mail error',e?.message);return {sent:false,reason:'network'};}
}

const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FONT="'Hind Siliguri','Noto Sans Bengali',-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
const SITE='https://hasanpay.nubd.site';

// Gmail-safe template: table layout, every style inline (Gmail strips
// <style>/classes), no external images, bulletproof button with an
// Outlook VML fallback, hidden preheader, plain-text twin.
function mailBody({preheader,title,name,body,expiry,link,linkLabel}){
 const greet=name?`আসসালামু আলাইকুম, ${esc(name)}`:'আসসালামু আলাইকুম';
 const btn=`
  <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${esc(link)}" style="width:280px;height:52px;v-text-anchor:middle;" arcsize="23%" fillcolor="#0a9d58" strokecolor="#067647"><v:textbox inset="0,0,0,0"><center style="font-family:${FONT};font-size:16px;font-weight:bold;color:#ffffff;">${esc(linkLabel)}</center></v:textbox></v:roundrect><![endif]-->
  <!--[if !mso]><!--><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr>
   <td align="center" bgcolor="#0a9d58" style="border-radius:12px;background-color:#0a9d58;">
    <a href="${esc(link)}" target="_blank" style="display:inline-block;padding:15px 40px;font-family:${FONT};font-size:16px;font-weight:bold;line-height:1.2;color:#ffffff;text-decoration:none;border-radius:12px;">${esc(linkLabel)}</a>
   </td></tr></table><!--<![endif]-->`;
 const html=`<!DOCTYPE html>
<html lang="bn" xmlns:v="urn:schemas-microsoft-com:vml"><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="color-scheme" content="light"/>
<meta name="supported-color-schemes" content="light"/>
<title>${esc(title)} — Hasan Pay</title></head>
<body style="margin:0;padding:0;background-color:#eef3f1;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#eef3f1;">${esc(preheader)}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef3f1" style="background-color:#eef3f1;">
<tr><td align="center" style="padding:28px 12px 36px;">
 <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
  <tr><td align="center" style="padding:0 0 18px;">
   <a href="${SITE}" target="_blank" style="text-decoration:none;">
    <span style="display:inline-block;width:44px;height:44px;line-height:44px;border-radius:13px;background-color:#067647;color:#ffffff;font-family:${FONT};font-size:22px;font-weight:bold;text-align:center;vertical-align:middle;">H</span>
    <span style="font-family:${FONT};font-size:26px;font-weight:bold;color:#0b2e24;vertical-align:middle;padding-left:10px;">Hasan <span style="color:#067647;">Pay</span></span>
   </a>
   <div style="font-family:${FONT};font-size:13px;color:#5b6b7c;padding-top:6px;">সব পেমেন্ট, এক ড্যাশবোর্ডে</div>
  </td></tr>
  <tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:18px;border:1px solid #dce6e0;padding:36px 36px 30px;">
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td style="font-family:${FONT};font-size:15px;color:#5b6b7c;padding-bottom:6px;">${greet}</td></tr>
    <tr><td style="font-family:${FONT};font-size:24px;font-weight:bold;line-height:1.35;color:#0b2e24;padding-bottom:12px;">${esc(title)}</td></tr>
    <tr><td style="font-family:${FONT};font-size:15px;line-height:1.7;color:#33424f;padding-bottom:18px;">${esc(body)}</td></tr>
    <tr><td align="left" style="padding-bottom:24px;">
     <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#e6f6ee;color:#067647;font-family:${FONT};font-size:13px;font-weight:bold;">⏱ Link-টি ${esc(expiry)} পর্যন্ত, একবারই কাজ করবে</span>
    </td></tr>
    <tr><td align="center" style="padding-bottom:26px;">${btn}</td></tr>
    <tr><td style="border-top:1px solid #e4ece8;padding-top:18px;font-family:${FONT};font-size:13px;line-height:1.6;color:#5b6b7c;">
     Button কাজ না করলে এই link-টি copy করে browser-এ বসান:
     <div style="margin-top:8px;padding:12px 14px;border-radius:10px;background-color:#f4f8f6;word-break:break-all;">
      <a href="${esc(link)}" target="_blank" style="color:#067647;text-decoration:none;">${esc(link)}</a>
     </div>
    </td></tr>
    <tr><td style="padding-top:20px;">
     <div style="padding:14px 16px;border-radius:12px;background-color:#fff8e6;border:1px solid #f2dfae;font-family:${FONT};font-size:13px;line-height:1.6;color:#6b5410;">
      <strong>নিরাপত্তা:</strong> Hasan Pay কখনো আপনার PIN, OTP বা password চায় না।
      কেউ চাইলে দেবেন না — এই link-টিও কারো সাথে share করবেন না।
     </div>
    </td></tr>
   </table>
  </td></tr>
  <tr><td align="center" style="padding:20px 16px 0;font-family:${FONT};font-size:13px;line-height:1.7;color:#7a8a96;">
   আপনি এই অনুরোধ না করে থাকলে email-টি উপেক্ষা করুন — কোনো পরিবর্তন হবে না।<br/>
   <a href="${SITE}" target="_blank" style="color:#067647;font-weight:bold;text-decoration:none;">hasanpay.nubd.site</a>
   &nbsp;·&nbsp; Hasan Pay — সব পেমেন্ট, এক ড্যাশবোর্ডে
  </td></tr>
 </table>
</td></tr></table>
</body></html>`;
 const text=`Hasan Pay — সব পেমেন্ট, এক ড্যাশবোর্ডে\n\n${name?'আসসালামু আলাইকুম, '+name:'আসসালামু আলাইকুম'}\n\n${title}\n\n${body}\nLink-টি ${expiry} পর্যন্ত, একবারই কাজ করবে।\n\n${linkLabel}: ${link}\n\nনিরাপত্তা: Hasan Pay কখনো PIN/OTP/password চায় না। এই link কারো সাথে share করবেন না।\nআপনি এই অনুরোধ না করে থাকলে email-টি উপেক্ষা করুন।\n\n${SITE}`;
 return {html,text};
}
export const passwordResetMail=(name,link)=>({
 subject:'Hasan Pay — Password reset করুন',
 ...mailBody({
  preheader:'নতুন password বসানোর link — ১ ঘণ্টা পর্যন্ত কাজ করবে।',
  title:'Password reset করুন',name,
  body:'আপনার Hasan Pay merchant account-এর password reset করার অনুরোধ পেয়েছি। নতুন password বসাতে নিচের button-এ click করুন। Reset হলে সব device থেকে logout হয়ে যাবেন।',
  expiry:'১ ঘণ্টা',link,linkLabel:'নতুন password বসান'})});
export const emailVerifyMail=(name,link)=>({
 subject:'Hasan Pay — Email verify করুন',
 ...mailBody({
  preheader:'Merchant account চালু করতে email verify করুন — link ২৪ ঘণ্টা পর্যন্ত কাজ করবে।',
  title:'Email verify করুন',name,
  body:'Hasan Pay-তে স্বাগতম! আপনার merchant account-এর email ঠিকানা নিশ্চিত করতে নিচের button-এ click করুন। Verify হয়ে গেলেই account ব্যবহারের জন্য প্রস্তুত।',
  expiry:'২৪ ঘণ্টা',link,linkLabel:'Email verify করুন'})});
