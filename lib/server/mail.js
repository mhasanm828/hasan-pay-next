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
function mailBody({title,body,link,linkLabel}){
 return {
  html:`<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px">
   <h2 style="color:#067647">Hasan Pay</h2><h3>${esc(title)}</h3>
   <p>${esc(body)}</p>
   <p><a href="${esc(link)}" style="display:inline-block;background:#0a9d58;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700">${esc(linkLabel)}</a></p>
   <p style="color:#5b6b7c;font-size:13px">Link কাজ না করলে এই ঠিকানাটা browser-এ বসান:<br/>${esc(link)}</p>
   <p style="color:#5b6b7c;font-size:13px">আপনি এই অনুরোধ না করে থাকলে email-টি উপেক্ষা করুন। Hasan Pay কখনো PIN/OTP/password চায় না।</p></div>`,
  text:`${title}\n\n${body}\n\n${linkLabel}: ${link}\n\nআপনি এই অনুরোধ না করে থাকলে email-টি উপেক্ষা করুন।`};
}
export const passwordResetMail=(name,link)=>({
 subject:'Hasan Pay — Password reset করুন',
 ...mailBody({title:'Password reset',
  body:`${name?name+', ':''}নিচের button-এ click করে নতুন password বসান। Link-টি ১ ঘণ্টা পর্যন্ত এবং একবারই কাজ করবে।`,
  link,linkLabel:'নতুন password বসান'})});
export const emailVerifyMail=(name,link)=>({
 subject:'Hasan Pay — Email verify করুন',
 ...mailBody({title:'Email verification',
  body:`${name?name+', ':''}Hasan Pay merchant account-এর email verify করতে নিচের button-এ click করুন। Link-টি ২৪ ঘণ্টা পর্যন্ত কাজ করবে।`,
  link,linkLabel:'Email verify করুন'})});
