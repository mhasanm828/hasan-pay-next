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
