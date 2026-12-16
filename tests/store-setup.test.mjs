import test from 'node:test'; import assert from 'node:assert';
import {dbConfigured,dbMode,requireDatabase,SETUP_MESSAGE} from '../lib/server/store.js';
test('no DATABASE_URL means setup-required, never a fallback',()=>{
 const old=process.env.DATABASE_URL; delete process.env.DATABASE_URL;
 try{
  assert.equal(dbConfigured(),false);
  assert.equal(dbMode(),'setup-required');
  assert.throws(()=>requireDatabase(),e=>e.code==='database_not_configured'&&e.status===503);
  assert.ok(SETUP_MESSAGE.includes('DATABASE_URL'));
 }finally{ if(old!==undefined)process.env.DATABASE_URL=old; }
});
