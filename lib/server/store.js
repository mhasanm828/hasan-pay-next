// Server-side data store: Neon Postgres when DATABASE_URL is set,
// otherwise an in-memory demo fallback so a deploy without env vars
// still works (data resets when the server restarts — the UI says so).
// Tables are created automatically on first use; no migration step.
import {neon} from '@neondatabase/serverless';
import {DEFAULT_OPTIONS} from '../options.js';

export const dbMode=()=>process.env.DATABASE_URL?'database':'demo-memory';

let sqlClient=null, schemaReady=null;
function sql(){
 if(!sqlClient)sqlClient=neon(process.env.DATABASE_URL);
 return sqlClient;
}
async function ensureSchema(){
 if(!schemaReady){
  schemaReady=(async()=>{
   const q=sql();
   await q`CREATE TABLE IF NOT EXISTS users(
     id TEXT PRIMARY KEY, name TEXT NOT NULL, business TEXT NOT NULL,
     email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '',
     password_hash TEXT NOT NULL, is_demo BOOLEAN DEFAULT FALSE,
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS sessions(
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS payment_options(
     id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
     color TEXT NOT NULL, initials TEXT DEFAULT '', enabled BOOLEAN DEFAULT TRUE,
     custom BOOLEAN DEFAULT FALSE, sort INT DEFAULT 0, account TEXT DEFAULT '', instructions TEXT DEFAULT '', qr_image TEXT DEFAULT '', icon_image TEXT DEFAULT '')`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS account TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS qr_image TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS icon_image TEXT DEFAULT ''`;
   await q`CREATE TABLE IF NOT EXISTS settings(
     key TEXT PRIMARY KEY, value TEXT DEFAULT '')`;
   await q`CREATE TABLE IF NOT EXISTS payments(
     id TEXT PRIMARY KEY, order_id TEXT NOT NULL, amount INT NOT NULL,
     method TEXT NOT NULL, trxid TEXT UNIQUE NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',
     customer_name TEXT DEFAULT '', customer_phone TEXT DEFAULT '',
     customer_email TEXT DEFAULT '', return_url TEXT DEFAULT '',
     note TEXT DEFAULT '', verified_by TEXT DEFAULT '',
     created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now())`;
   const rows=await q`SELECT count(*)::int AS c FROM payment_options`;
   if(rows[0].c===0){
    for(let i=0;i<DEFAULT_OPTIONS.length;i++){
     const o=DEFAULT_OPTIONS[i];
     await q`INSERT INTO payment_options(id,name,category,color,initials,enabled,custom,sort)
       VALUES(${o.id},${o.name},${o.category},${o.color},${o.initials},${o.enabled},FALSE,${i})
       ON CONFLICT(id) DO NOTHING`;
    }
   }
  })().catch(e=>{schemaReady=null;throw e;});
 }
 return schemaReady;
}

// ---- in-memory fallback (demo only) ----
function mem(){
 if(!globalThis.__hasanPayMem){
  globalThis.__hasanPayMem={users:new Map(),sessions:new Map(),
   options:DEFAULT_OPTIONS.map(o=>({...o,account:'',instructions:'',qrImage:'',iconImage:''})),payments:new Map(),settings:{}};
 }
 return globalThis.__hasanPayMem;
}
const pub=u=>u?{id:u.id,name:u.name,business:u.business,email:u.email,
 phone:u.phone||'',isDemo:!!(u.isDemo??u.is_demo),mode:dbMode()}:null;

export async function findUserByEmail(email){
 if(dbMode()==='database'){
  await ensureSchema();
  const r=await sql()`SELECT * FROM users WHERE email=${email}`;
  return r[0]||null;
 }
 return [...mem().users.values()].find(u=>u.email===email)||null;
}
export async function createUser(u){
 if(dbMode()==='database'){
  await ensureSchema();
  await sql()`INSERT INTO users(id,name,business,email,phone,password_hash,is_demo)
    VALUES(${u.id},${u.name},${u.business},${u.email},${u.phone||''},${u.passwordHash},${!!u.isDemo})`;
 }else mem().users.set(u.id,{...u});
 return pub(u);
}
export async function createSession(tokenHash,userId,expiresAt){
 if(dbMode()==='database'){
  await ensureSchema();
  await sql()`INSERT INTO sessions(token_hash,user_id,expires_at)
    VALUES(${tokenHash},${userId},${expiresAt.toISOString()})`;
 }else mem().sessions.set(tokenHash,{userId,expiresAt:expiresAt.getTime()});
}
export async function userForSession(tokenHash){
 if(!tokenHash)return null;
 if(dbMode()==='database'){
  await ensureSchema();
  const r=await sql()`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=${tokenHash} AND s.expires_at>now()`;
  return pub(r[0]);
 }
 const s=mem().sessions.get(tokenHash);
 if(!s||s.expiresAt<Date.now())return null;
 return pub(mem().users.get(s.userId));
}
export async function deleteSession(tokenHash){
 if(!tokenHash)return;
 if(dbMode()==='database'){
  await ensureSchema();
  await sql()`DELETE FROM sessions WHERE token_hash=${tokenHash}`;
 }else mem().sessions.delete(tokenHash);
}
export async function getOptions(){
 if(dbMode()==='database'){
  await ensureSchema();
  const r=await sql()`SELECT id,name,category,color,initials,enabled,custom
    FROM payment_options ORDER BY sort,id`;
  return r.map(o=>({...o,enabled:!!o.enabled,custom:!!o.custom}));
 }
 return mem().options.map(o=>({...o}));
}
export async function replaceOptions(options){
 if(dbMode()==='database'){
  await ensureSchema();
  const q=sql();
  await q`DELETE FROM payment_options`;
  for(let i=0;i<options.length;i++){
   const o=options[i];
   await q`INSERT INTO payment_options(id,name,category,color,initials,enabled,custom,sort,account,instructions,qr_image,icon_image)
     VALUES(${o.id},${o.name},${o.category},${o.color},${o.initials||''},${!!o.enabled},${!!o.custom},${i},${o.account||''},${o.instructions||''},${o.qrImage||''},${o.iconImage||''})`;
  }
 }else mem().options=options.map(o=>({...o}));
 return getOptions();
}
export {pub as publicUser};

// ---- checkout payments (pending → verified/rejected by admin) ----
const pubPayment=r=>r?{id:r.id,orderId:r.order_id??r.orderId,amount:r.amount,
 method:r.method,trxid:r.trxid,status:r.status,
 customerName:r.customer_name??r.customerName??'',
 customerPhone:r.customer_phone??r.customerPhone??'',
 customerEmail:r.customer_email??r.customerEmail??'',
 returnUrl:r.return_url??r.returnUrl??'',note:r.note||'',
 verifiedBy:r.verified_by??r.verifiedBy??'',
 createdAt:r.created_at??r.createdAt,updatedAt:r.updated_at??r.updatedAt}:null;
export async function findPaymentByTrxId(trxid){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`SELECT * FROM payments WHERE trxid=${trxid}`;
  return pubPayment(r[0]);}
 return pubPayment([...mem().payments.values()].find(x=>x.trxid===trxid));
}
export async function createPayment(pay){
 if(dbMode()==='database'){await ensureSchema();
  await sql()`INSERT INTO payments(id,order_id,amount,method,trxid,status,
    customer_name,customer_phone,customer_email,return_url)
   VALUES(${pay.id},${pay.orderId},${pay.amount},${pay.method},${pay.trxid},'pending',
    ${pay.customerName||''},${pay.customerPhone||''},${pay.customerEmail||''},${pay.returnUrl||''})`;
 }else mem().payments.set(pay.id,{...pay,status:'pending',
   createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
 return findPaymentById(pay.id);
}
export async function findPaymentById(id){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`SELECT * FROM payments WHERE id=${id}`;
  return pubPayment(r[0]);}
 return pubPayment(mem().payments.get(id));
}
export async function findPaymentByOrder(orderId){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`SELECT * FROM payments WHERE order_id=${orderId}
    ORDER BY created_at DESC LIMIT 1`;
  return pubPayment(r[0]);}
 const list=[...mem().payments.values()].filter(x=>x.orderId===orderId);
 return pubPayment(list[list.length-1]);
}
export async function listPayments(limit=100){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`SELECT * FROM payments ORDER BY created_at DESC LIMIT ${limit}`;
  return r.map(pubPayment);}
 return [...mem().payments.values()].reverse().slice(0,limit).map(pubPayment);
}
export async function setPaymentStatus(id,status,verifiedBy,note=''){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`UPDATE payments SET status=${status},verified_by=${verifiedBy},
    note=${note},updated_at=now() WHERE id=${id} RETURNING *`;
  return pubPayment(r[0]);}
 const pay=mem().payments.get(id); if(!pay)return null;
 Object.assign(pay,{status,verifiedBy,note,updatedAt:new Date().toISOString()});
 return pubPayment(pay);
}

// ---- site settings (merchant/support/default returnUrl) ----
export const DEFAULT_SETTINGS={merchantName:'Marketing Fest (Demo)',
 supportPhone:'',supportEmail:'',defaultReturnUrl:''};
export async function getSettings(){
 if(dbMode()==='database'){await ensureSchema();
  const r=await sql()`SELECT key,value FROM settings`;
  const out={...DEFAULT_SETTINGS};
  for(const row of r)if(row.key in out)out[row.key]=row.value;
  return out;}
 return {...DEFAULT_SETTINGS,...mem().settings};
}
export async function saveSettings(patch){
 const clean={};
 for(const k of Object.keys(DEFAULT_SETTINGS))
  if(typeof patch[k]==='string')clean[k]=patch[k].trim().slice(0,300);
 if(dbMode()==='database'){await ensureSchema();
  for(const [k,v] of Object.entries(clean))
   await sql()`INSERT INTO settings(key,value) VALUES(${k},${v})
     ON CONFLICT(key) DO UPDATE SET value=${v}`;
 }else Object.assign(mem().settings,clean);
 return getSettings();
}
