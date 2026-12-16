import test from 'node:test'; import assert from 'node:assert';
import {merchantIdFor,isMerchantId,normalizeMerchantId} from '../lib/merchant.js';

test('merchantIdFor derives HP-XXXXXXXXXX from a uuid',()=>{
 const id=merchantIdFor('123e4567-e89b-12d3-a456-426614174000');
 assert.equal(id,'HP-123E4567E8');
 assert.match(id,/^HP-[0-9A-F]{10}$/);
 assert.equal(merchantIdFor('123e4567-e89b-12d3-a456-426614174000'),id); // deterministic
});
test('different uuids give different merchant ids',()=>{
 assert.notEqual(merchantIdFor('aaaaaaaa-0000-4000-8000-000000000000'),
  merchantIdFor('bbbbbbbb-0000-4000-8000-000000000000'));
});
test('merchantIdFor rejects non-uuid input',()=>{
 for(const bad of ['',null,undefined,'hello','HP-123','zzzzzzzzzz'])
  assert.equal(merchantIdFor(bad),null);
});
test('isMerchantId validates the exact format',()=>{
 assert.equal(isMerchantId('HP-123E4567E8'),true);
 assert.equal(isMerchantId('HP-123E4567E'),false);   // too short
 assert.equal(isMerchantId('HP-123E4567E89'),false); // too long
 assert.equal(isMerchantId('hp-123e4567e8'),false);  // canonical is uppercase
 assert.equal(isMerchantId('HP-123E4567EG'),false);  // G is not hex
 assert.equal(isMerchantId(''),false);
 assert.equal(isMerchantId(null),false);
});
test('normalizeMerchantId uppercases valid ids, rejects the rest',()=>{
 assert.equal(normalizeMerchantId(' hp-123e4567e8 '),'HP-123E4567E8');
 assert.equal(normalizeMerchantId('HP-123E4567E8'),'HP-123E4567E8');
 assert.equal(normalizeMerchantId('nope'),'');
 assert.equal(normalizeMerchantId(''),'');
 assert.equal(normalizeMerchantId(undefined),'');
});
