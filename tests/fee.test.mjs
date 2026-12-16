import test from 'node:test'; import assert from 'node:assert/strict';
import {computeFee,feeLabel,validateOption} from '../lib/options.js';
test('fee percent + fixed, total auto',()=>{
 assert.deepEqual(computeFee(999,{feePercent:1.5,feeFixed:10}),
  {amount:999,feePercent:1.5,feeFixed:10,fee:25,total:1024});
 assert.deepEqual(computeFee(999,{}),
  {amount:999,feePercent:0,feeFixed:0,fee:0,total:999});
 assert.equal(computeFee(1000,{feePercent:2}).total,1020);
 assert.equal(computeFee(1000,{feeFixed:15}).total,1015);
 assert.equal(feeLabel({feePercent:1.5,feeFixed:10}),'Fee: 1.5% + ৳10');
 assert.equal(feeLabel({}),'Fee নেই');});
test('validateOption fee bounds',()=>{
 const ok=validateOption({name:'X Pay',feePercent:'1.5',feeFixed:'10'},[]);
 assert.equal(ok.ok,true); assert.equal(ok.value.feePercent,1.5);
 assert.equal(ok.value.feeFixed,10);
 assert.equal(validateOption({name:'X Pay',feePercent:101},[]).ok,false);
 assert.equal(validateOption({name:'X Pay',feeFixed:-1},[]).ok,false);
 assert.equal(validateOption({name:'X Pay',feeFixed:1.5},[]).ok,false);});
test('fee + QR wiring present',async()=>{
 const {readFile}=await import('node:fs/promises');
 const read=p=>readFile(new URL(p,import.meta.url),'utf8');
 const store=await read('../lib/server/store.js');
 const submit=await read('../app/api/checkout/submit/route.js');
 const checkout=await read('../app/checkout/page.js');
 const manager=await read('../app/components/OptionsManager.js');
 assert.match(store,/fee_percent/); assert.match(store,/ADD COLUMN IF NOT EXISTS total/);
 assert.match(submit,/computeFee\(v\.amount,method\)/);
 assert.match(checkout,/মোট দিতে হবে/); assert.match(checkout,/width=\{220\}/); assert.doesNotMatch(checkout,/One Tap/);
 assert.match(manager,/Bangla QR ছবি Upload/); assert.match(manager,/o\.id==='banglaqr'&&<span/);
 assert.match(manager,/opt-fee-percent/);
 assert.match(checkout,/Pending \/ Review/); assert.match(checkout,/সেকেন্ডে/);
 assert.match(checkout,/cancelUrl/);});
