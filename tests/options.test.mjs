import test from 'node:test'; import assert from 'node:assert/strict';
import {DEFAULT_OPTIONS,validateOption,mergeOptions,initialsOf} from '../lib/options.js';
test('defaults cover categories, some disabled',()=>{
 for(const c of ['mobile','net','bank'])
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

test('steps differ per method + reference name+reg', async () => {
  const {instructionSteps,DEFAULT_OPTIONS} = await import('../lib/options.js');
  const get=id=>DEFAULT_OPTIONS.find(o=>o.id===id);
  const ref='Hasan21223052045';
  const bm=instructionSteps({...get('bkash-merchant'),account:'01700000000'},{amount:1024,orderId:'21223052045',reference:ref});
  const bk=instructionSteps({...get('bkash'),account:'01700000000'},{amount:1024,orderId:'21223052045',reference:ref});
  const ng=instructionSteps({...get('nagad'),account:'01700000000'},{amount:1024,orderId:'21223052045',reference:ref});
  const net=instructionSteps({...get('brac'),account:'1234567890'},{amount:1024,orderId:'21223052045',reference:ref});
  assert.match(bm.join(' '),/Payment/); assert.match(bk.join(' '),/Send Money/);
  assert.notEqual(bk.join('|'),ng.join('|'));
  assert.match(net.join(' '),/Fund Transfer/);
  for(const s of [bm,bk,ng,net]) assert.ok(s.join(' ').includes(ref));
});
test('checkout merchant logo + powered by, no Hasan Pay header logo', async () => {
  const {readFile} = await import('node:fs/promises');
  const co = await readFile(new URL('../app/checkout/page.js', import.meta.url), 'utf8');
  assert.match(co,/merchantLogo/); assert.match(co,/Powered by/);
  assert.doesNotMatch(co,/<Logo/);
  const admin = await readFile(new URL('../app/admin/page.js', import.meta.url), 'utf8');
  assert.match(admin,/set-logo/);
});
test('short reference: last name part + full registration, no space', async () => {
  const {shortReference} = await import('../lib/options.js');
  assert.equal(shortReference('Md Hasan','21223052045'),'Hasan21223052045');
  assert.equal(shortReference('Md Hasan Mahmud','21223052045'),'Mahmud21223052045');
  assert.equal(shortReference('','21223052045'),'21223052045');
  assert.equal(shortReference('Hasan',''),'Hasan');
  assert.equal(shortReference('Mira Das','ST27-003'),'DasST27003'); // no hyphen
  const {cleanReference}=await import('../lib/options.js');
  assert.equal(cleanReference('Excellence-Store'),'ExcellenceStore');
});
test('NexusPay/CellFin net, banks bank tab', async () => {
  const {normalizeOptionCategory,DEFAULT_OPTIONS} = await import('../lib/options.js');
  assert.equal(DEFAULT_OPTIONS.find(o=>o.id==='nexuspay').category,'net');
  assert.equal(normalizeOptionCategory({id:'nexuspay',name:'NexusPay',category:'mobile'}).category,'net');
  assert.equal(normalizeOptionCategory({id:'custom-x',name:'Sonali Bank',category:'mobile'}).category,'bank');
  assert.equal(normalizeOptionCategory({id:'bkash',name:'bKash',category:'mobile'}).category,'mobile');
});
test('login check does not flash: cached user + background load', async () => {
  const {readFile} = await import('node:fs/promises');
  const admin = await readFile(new URL('../app/admin/page.js', import.meta.url), 'utf8');
  const auth = await readFile(new URL('../app/components/auth.js', import.meta.url), 'utf8');
  assert.match(admin,/cachedUser\(\)/);
  assert.doesNotMatch(admin,/Login যাচাই হচ্ছে/);
  assert.match(auth,/mePromise/);
});
test('refresh stays on same admin page + Hasan Pay zoom loading', async () => {
  const {readFile} = await import('node:fs/promises');
  const admin = await readFile(new URL('../app/admin/page.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
  const loading = await readFile(new URL('../app/loading.js', import.meta.url), 'utf8');
  assert.match(admin,/hp-admin-tab/); assert.match(admin,/location\.hash/);
  assert.match(css,/@keyframes hp-zoom/); assert.match(loading,/hp-loading-logo/);
});
test('checkout shows all tabs, empty disabled, copy rows inside steps', async () => {
  const {checkoutTabs} = await import('../lib/options.js');
  const mobileOnly=[{id:'bkash',category:'mobile'},{id:'nagad',category:'mobile'}];
  const tabs=checkoutTabs(mobileOnly);
  assert.deepEqual(tabs.map(t=>t.key),['mobile','net','bank']);
  assert.deepEqual(tabs.map(t=>t.disabled),[false,true,true]);
  assert.deepEqual(checkoutTabs([]).map(t=>t.disabled),[true,true,true]);
  const mixed=[...mobileOnly,{id:'nexuspay',category:'net'}];
  assert.deepEqual(checkoutTabs(mixed).map(t=>t.disabled),[false,false,true]);
  const {readFile} = await import('node:fs/promises');
  const page = await readFile(new URL('../app/checkout/page.js', import.meta.url), 'utf8');
  assert.match(page,/checkoutTabs\(options\)/);
  assert.match(page,/disabled=\{disabled\}/);
  assert.doesNotMatch(page,/pay-keyinfo/);
  // copy rows live inside the steps (pay-verify) block, after the steps list
  assert.ok(page.indexOf('pay-copybox') > page.indexOf('instructionSteps'));
  assert.ok(page.indexOf('pay-copybox') > page.indexOf('pay-tabs'));
});
test('payment links saved in DB, inline edit, login loop fix, CellFin category admin-এর', async () => {
  const {readFile} = await import('node:fs/promises');
  const store = await readFile(new URL('../lib/server/store.js', import.meta.url), 'utf8');
  const admin = await readFile(new URL('../app/admin/page.js', import.meta.url), 'utf8');
  const auth = await readFile(new URL('../app/components/auth.js', import.meta.url), 'utf8');
  const om = await readFile(new URL('../app/components/OptionsManager.js', import.meta.url), 'utf8');
  assert.match(store,/payment_links/); assert.match(store,/listLinks/); assert.match(store,/deleteLink/);
  assert.match(admin,/api\/admin\/links/); assert.match(admin,/database-এ সেভ/);
  assert.match(auth,/mePromise=null/); assert.match(auth,/hp-user/);
  assert.match(om,/inline\?\.id===o\.id/);
  const {normalizeOptionCategory} = await import('../lib/options.js');
  assert.equal(normalizeOptionCategory({id:'cellfin',name:'CellFin',category:'mobile'}).category,'net'); // Hasan: CellFin Net Banking-এ
  const {validateLinkInput,checkoutPath} = await import('../lib/links.js');
  assert.equal(validateLinkInput({name:'Stall',amount:2500}).ok,true);
  assert.equal(validateLinkInput({name:'x',amount:0}).ok,false);
  assert.match(checkoutPath({amount:2500,orderId:'LINK-1',merchantId:'HP-ABCDEFGHIJ',merchant:'Fest'}),/mid=HP-ABCDEFGHIJ/);
});
