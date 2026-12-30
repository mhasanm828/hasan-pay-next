import test from 'node:test'; import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {emailVerifyMail,passwordResetMail} from '../lib/server/mail.js';

const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const LINK='https://hasanpay.nubd.site/verify-email?token=abc123';

for(const [label,make,expiry] of [
 ['verify',emailVerifyMail,'২৪ ঘণ্টা'],
 ['reset',passwordResetMail,'১ ঘণ্টা']]){
 test(`mail template (${label}): Gmail-safe, dynamic, escaped`,()=>{
  const m=make('<script>alert(1)</script> & "Co"',LINK);
  // Button + fallback both carry the link
  assert.ok(m.html.split(LINK).length-1>=3,'button, VML and fallback link');
  assert.ok(m.text.includes(LINK));
  // Name is greeted but HTML-escaped, never raw markup
  assert.ok(m.html.includes('&lt;script&gt;'));
  assert.ok(!m.html.includes('<script>alert'));
  // Dynamic expiry badge + preheader
  assert.ok(m.html.includes(expiry));
  assert.ok(m.html.includes('display:none'),'hidden preheader');
  // Gmail-safe: no <style>, no classes, no external images, inline only
  assert.ok(!/<style[\s>]/i.test(m.html));
  assert.ok(!/\sclass=/i.test(m.html));
  assert.ok(!/<img[\s>]/i.test(m.html));
  assert.ok(m.html.includes('max-width:600px'));
  assert.ok(m.html.includes('color-scheme'));
  assert.ok(m.html.includes('hasanpay.nubd.site'));
  assert.ok(m.html.includes('PIN'));
  assert.ok(m.subject.startsWith('Hasan Pay'));
 });
}

test('mail template: no name still greets cleanly',()=>{
 const m=emailVerifyMail('',LINK);
 assert.ok(m.html.includes('আসসালামু আলাইকুম'));
 assert.ok(!m.html.includes('আসসালামু আলাইকুম,'));
});

test('verify page: token consumed only on click, never on load',async()=>{
 const src=await read('../app/verify-email/page.js');
 assert.ok(!src.includes('useEffect'),'no effect may POST the single-use token');
 assert.ok(src.includes('onClick={verify}'));
 assert.ok(src.includes("'/api/auth/verify'"));
 assert.ok(src.includes('busy.current'),'double-click guard');
 assert.ok(src.includes("'missing'"),'missing-token state');
 assert.ok(src.includes('Email verify হয়ে গেছে'),'success state');
});
