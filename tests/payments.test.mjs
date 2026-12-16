import test from 'node:test'; import assert from 'node:assert/strict';
import {parseAmount,parseTrxId,validatePayment,parseOrderId,isValidHttpsUrl} from '../lib/payments.js';
test('amount bounds + integers',()=>{assert.equal(parseAmount(2500).value,2500);assert.equal(parseAmount('1,250').value,1250);
 for(const v of [0,-5,10.5,'abc',500001,NaN]) assert.equal(parseAmount(v).ok,false,String(v));});
test('trxid format',()=>{assert.equal(parseTrxId(' abc12345 ').value,'ABC12345');
 for(const v of ['','SHORT','HAS SPACE1','TOOLONGTRXID12345','ABC-123']) assert.equal(parseTrxId(v).ok,false,v);});
test('validatePayment happy + errors',()=>{
 assert.deepEqual(validatePayment({amount:500,method:'bKash',trxid:'ABC12345',orderId:'ORD-1'}),
  {ok:true,amount:500,method:'bKash',trxid:'ABC12345',orderId:'ORD-1'});
 assert.equal(validatePayment(null).code,'invalid_body');
 assert.equal(validatePayment({amount:0,method:'bKash',trxid:'ABC12345'}).code,'invalid_amount');
 assert.equal(validatePayment({amount:5,method:'<script>',trxid:'ABC12345'}).code,'invalid_method');
 assert.equal(validatePayment({amount:5,method:'Nagad',trxid:'x'}).code,'invalid_trxid');});
test('order id sanitised, https urls only',()=>{assert.equal(parseOrderId('<script>'),'');assert.equal(parseOrderId(''),'');
 assert.equal(validatePayment({amount:5,method:'bKash',trxid:'ABC12345'}).code,'invalid_order');
 assert.equal(parseOrderId('STALL-001'),'STALL-001');assert.equal(isValidHttpsUrl('https://x.com/hook'),true);
 assert.equal(isValidHttpsUrl('http://x.com'),false);assert.equal(isValidHttpsUrl('nope'),false);});
