import test from 'node:test'; import assert from 'node:assert';
import {parseReturnUrl,buildReturnRedirect} from '../lib/checkout.js';
test('returnUrl https + allowlist',()=>{
 assert.equal(parseReturnUrl('https://marketing-fest.bmcollege.site/return').ok,true);
 assert.equal(parseReturnUrl('http://evil.example/x').ok,false);
 assert.equal(parseReturnUrl('http://localhost:3000/return').ok,true);
 assert.equal(parseReturnUrl('https://evil.example/x','marketing-fest.bmcollege.site').ok,false);
 assert.equal(parseReturnUrl('').value,'');
});
test('return redirect carries pending status',()=>{
 const u=buildReturnRedirect('https://fest.example/return?a=1',
  {status:'pending',orderId:'REG-1',paymentId:'p1'});
 assert.ok(u.includes('status=pending')&&u.includes('orderId=REG-1')&&u.includes('a=1'));
});
import {instructionSteps} from '../lib/options.js';
test('instruction steps fill number/amount/reference, PIN warning',()=>{
 const steps=instructionSteps({name:'bKash',category:'mobile',account:'01XXXXXXXXX'},
  {amount:999,orderId:'REG-1'});
 assert.ok(steps.some(s=>s.includes('01XXXXXXXXX')));
 assert.ok(steps.some(s=>s.includes('REG1'))); // hyphen stripped from reference
 assert.ok(!steps.some(s=>s.includes('REG-1')));
 assert.ok(steps.some(s=>s.includes('PIN')));
 const custom=instructionSteps({name:'X',category:'mobile',account:'01',
  instructions:'ধাপ এক {amount}\nধাপ দুই'},{amount:500,orderId:'R'});
 assert.equal(custom.length,2); assert.ok(custom[0].includes('500'));
});
