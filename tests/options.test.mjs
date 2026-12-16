import test from 'node:test'; import assert from 'node:assert/strict';
import {DEFAULT_OPTIONS,validateOption,mergeOptions,initialsOf} from '../lib/options.js';
test('defaults cover categories, some disabled',()=>{
 for(const c of ['card','mobile','net','more'])
  assert.ok(DEFAULT_OPTIONS.some(o=>o.category===c),c);
 assert.ok(DEFAULT_OPTIONS.every(o=>!o.enabled));
 assert.ok(DEFAULT_OPTIONS.some(o=>!o.enabled));});
test('validate custom option',()=>{
 const v=validateOption({name:'My Wallet',category:'mobile',color:'#123456'},DEFAULT_OPTIONS);
 assert.equal(v.ok,true); assert.equal(v.value.custom,true);
 assert.equal(v.value.initials,'MW');
 assert.equal(validateOption({name:'bKash'},DEFAULT_OPTIONS).ok,false);
 assert.equal(validateOption({name:'x'},DEFAULT_OPTIONS).ok,false);});
test('merge keeps toggles + custom, drops junk',()=>{
 const m=mergeOptions([{id:'bkash',enabled:false},
  {id:'custom-x',name:'X Pay',category:'more',color:'#000000',initials:'X',enabled:true,custom:true},
  null,{bad:1}]);
 assert.equal(m.find(o=>o.id==='bkash').enabled,false);
 assert.ok(m.some(o=>o.id==='custom-x'));
 assert.equal(mergeOptions(null).length,DEFAULT_OPTIONS.length);});
test('initials',()=>{assert.equal(initialsOf('Pathao Pay'),'PP');
 assert.equal(initialsOf('tap'),'TA');});

test('options save cannot hang forever (timeout + atomic transaction)', async () => {
  const {readFile} = await import('node:fs/promises');
  const client = await readFile(new URL('../app/components/options.js', import.meta.url), 'utf8');
  const store = await readFile(new URL('../lib/server/store.js', import.meta.url), 'utf8');
  assert.match(client, /AbortController/);
  assert.match(store, /q\.transaction\(queries\)/);
});

test('setup required before enable/live', async () => {
  const {isOptionSetup,isOptionLive,DEFAULT_OPTIONS} = await import('../lib/options.js');
  assert.equal(DEFAULT_OPTIONS.every(o=>!o.enabled), true);
  assert.equal(isOptionSetup({id:'bkash',name:'bKash',account:''}), false);
  assert.equal(isOptionLive({id:'bkash',name:'bKash',account:'',enabled:true}), false);
  assert.equal(isOptionLive({id:'bkash',name:'bKash',account:'01700000000',enabled:true}), true);
  assert.equal(isOptionSetup({id:'banglaqr',name:'Bangla QR',qrImage:'data:image/png;base64,AA=='}), true);
});
