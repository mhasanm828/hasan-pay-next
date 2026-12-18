import test from 'node:test'; import assert from 'node:assert';
import {hashPassword,verifyPassword} from '../lib/server/auth.js';
test('scrypt hash verifies only correct password',async()=>{
 const h=await hashPassword('Secret123');
 assert.ok(h.startsWith('scrypt$')); assert.ok(!h.includes('Secret123'));
 assert.equal(await verifyPassword('Secret123',h),true);
 assert.equal(await verifyPassword('wrong',h),false);
 assert.equal(await verifyPassword('Secret123','garbage'),false);
});
test('same password hashes differ (random salt)',async()=>{
 assert.notEqual(await hashPassword('Secret123'),await hashPassword('Secret123'));
});
import {readFileSync} from 'node:fs';
test('signup client sends confirm password to server',()=>{
 const src=readFileSync(new URL('../app/components/auth.js',import.meta.url),'utf8');
 assert.match(src,/confirm:password/);
});
test('session cookie always persistent (refresh keeps login)',()=>{
 const src=readFileSync(new URL('../lib/server/auth.js',import.meta.url),'utf8');
 assert.match(src,/Max-Age=\$\{days\*86400\}/);
});
import {crossOrigin,rateLimited} from '../lib/server/auth.js';
test('crossOrigin blocks foreign Origin, allows same-host and none',()=>{
 const mk=o=>({url:'https://pay.example/api/x',headers:new Map(o?[['origin',o]]:[])});
 // headers.get shim
 const req=o=>{const m=mk(o);return{url:m.url,headers:{get:k=>m.headers.get(k)||null}};};
 assert.equal(crossOrigin(req('https://evil.example')),true);
 assert.equal(crossOrigin(req('https://pay.example')),false);
 assert.equal(crossOrigin(req(null)),false);
});
test('verifyPassword rejects absurd stored scrypt params',async()=>{
 assert.equal(await verifyPassword('x','scrypt$1073741824$8$1$AAAA$AAAAAAAAAAAAAAAAAAAAAA=='),false);
});
test('login route never reveals account existence',()=>{
 const src=readFileSync(new URL('../app/api/auth/login/route.js',import.meta.url),'utf8');
 assert.ok(!src.includes('account_not_found')); assert.match(src,/verifyDummy/);
});
test('status API exposes no customer name/phone',()=>{
 const src=readFileSync(new URL('../app/api/payments/status/route.js',import.meta.url),'utf8');
 assert.ok(!/customerName:p\.|customerPhone:p\./.test(src));
});
