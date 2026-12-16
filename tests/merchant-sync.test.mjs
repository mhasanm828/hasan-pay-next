import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveMerchantDisplay} from '../lib/checkout.js';
import {checkoutPath} from '../lib/links.js';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

// Regression (16 Dec 2026): Settings-এ merchant নাম/logo বদলালেও
// checkout পুরনো তথ্য দেখাত, কারণ checkout URL-এর &merchant=
// snapshot-কে Settings-এর উপরে রাখত।
test('settings update wins over old link snapshot + signup business',()=>{
 const oldLink={business:'Signup Old Shop',merchantParam:'Signup Old Shop'};
 const before=resolveMerchantDisplay({...oldLink,
  settings:{merchantName:'Signup Old Shop',merchantLogo:'data:image/png;base64,OLD',
   supportPhone:'01700000000',supportEmail:''}});
 assert.equal(before.name,'Signup Old Shop');
 // Merchant renames + new logo in Settings; same old link is reused.
 const after=resolveMerchantDisplay({...oldLink,
  settings:{merchantName:'BMC Marketing Fest',merchantLogo:'data:image/png;base64,NEW',
   supportPhone:'01800000000',supportEmail:'help@example.com'}});
 assert.equal(after.name,'BMC Marketing Fest');
 assert.equal(after.logo,'data:image/png;base64,NEW');
 assert.equal(after.support,'01800000000 · help@example.com');
});
test('logo/support removed in settings clears on checkout (no stale)',()=>{
 const d=resolveMerchantDisplay({business:'Old',merchantParam:'Old',
  settings:{merchantName:'New Name',merchantLogo:'',supportPhone:'',supportEmail:''}});
 assert.deepEqual(d,{name:'New Name',logo:'',support:''});
});
test('fallbacks only when settings has no name: business, then param',()=>{
 assert.equal(resolveMerchantDisplay({settings:{merchantName:''},
  business:'Account Business',merchantParam:'Link Name'}).name,'Account Business');
 assert.equal(resolveMerchantDisplay({settings:{},
  merchantParam:'Link Name'}).name,'Link Name');
 assert.equal(resolveMerchantDisplay({}).name,'Hasan Pay');
});
test('new payment links carry mid only, no merchant name snapshot',()=>{
 const url=checkoutPath({amount:999,orderId:'REG-1',
  merchantId:'HP-ABCDEFGHIJ',merchant:'Old Name'});
 assert.match(url,/mid=HP-ABCDEFGHIJ/);
 assert.doesNotMatch(url,/merchant=/);
});
test('checkout reads settings no-store and never seeds name from URL',()=>{
 const page=read('../app/checkout/page.js');
 assert.match(page,/resolveMerchantDisplay/);
 assert.match(page,/\/api\/settings\?mid=/);
 assert.match(page,/cache:'no-store'/);
 assert.doesNotMatch(page,/if\(merchantParam\)setMerchant/);
 assert.doesNotMatch(page,/useState\(merchantParam/);
});
test('saveSettings syncs users.business with settings merchant name',()=>{
 const store=read('../lib/server/store.js');
 assert.match(store,/UPDATE users SET business=\$\{clean\.merchantName\} WHERE id=\$\{userId\}/);
 // Legacy empty settings name surfaces the account business name.
 assert.match(store,/if\(!out\.merchantName\)/);
});
test('integration snippet sends mid, not a merchant name snapshot',()=>{
 const admin=read('../app/admin/page.js');
 assert.doesNotMatch(admin,/&merchant=/);
 assert.doesNotMatch(admin,/merchant:gen\.merchant/);
 assert.match(admin,/&mid=/);
});
