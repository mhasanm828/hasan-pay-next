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
