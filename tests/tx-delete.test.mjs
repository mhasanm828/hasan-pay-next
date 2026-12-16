import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('transaction delete: own-only API + confirm UI',()=>{
 const route=read('../app/api/admin/payments/[id]/route.js');
 assert.match(route,/export async function DELETE/);
 assert.match(route,/deletePayment\(user\.id,id\)/);
 const store=read('../lib/server/store.js');
 assert.match(store,/DELETE FROM payments WHERE id=\$\{id\} AND user_id=\$\{userId\}/);
 const admin=read('../app/admin/page.js');
 assert.match(admin,/🗑 Delete/);
 assert.match(admin,/এই transaction মুছে ফেলবেন\? ফেরত আনা যাবে না।/);
 assert.match(admin,/হ্যাঁ, মুছুন/);
 assert.match(admin,/method:'DELETE'/);
});
test('status Received/Failed/Pending পরে বদলানো যায়',()=>{
 const admin=read('../app/admin/page.js');
 for(const a of ['verify','reject','pending'])
  assert.match(admin,new RegExp("markPayment\\(t\\.id,'"+a+"'\\)"));
 assert.match(admin,/ভুল হলে পরে আবার অন্য status চাপলেই বদলে যাবে/);
});
