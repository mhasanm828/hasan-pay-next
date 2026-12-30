// Server-side data store: Neon Postgres via DATABASE_URL only.
// There is NO in-memory/demo fallback: without DATABASE_URL every
// data call fails with a clear setup error (see SETUP_MESSAGE).
// Tables are created automatically on first use; no migration step.
//
// Per-account model (v2.5.0): every user is a merchant with a public
// merchant_id (HP-XXXXXXXXXX, goes in checkout links as ?mid=) and an
// optional secret API key (hp_live_..., only its SHA-256 hash stored).
// payment_options / settings / payments all carry user_id — one
// merchant can never see or change another merchant's data. Legacy
// global rows (user_id NULL, from before v2.5.0) are assigned to the
// oldest user on first run, so the original owner's options/settings/
// payments stay exactly as they were.
import {neon} from '@neondatabase/serverless';
import {normalizeOptionCategory} from '../options.js';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {deriveSigningKey} from './signing.js';
import {DEFAULT_OPTIONS} from '../options.js';
import {merchantIdFor,normalizeMerchantId} from '../merchant.js';

export const dbConfigured=()=>!!process.env.DATABASE_URL;
export const dbMode=()=>dbConfigured()?'database':'setup-required';
export const SETUP_MESSAGE='Database সেটআপ হয়নি — Vercel-এ DATABASE_URL (Neon Postgres) বসিয়ে আবার deploy করুন। README-তে ধাপে ধাপে নির্দেশনা আছে।';
export class DatabaseNotConfigured extends Error{
 constructor(){super(SETUP_MESSAGE);this.code='database_not_configured';this.status=503;}
}
export function requireDatabase(){if(!dbConfigured())throw new DatabaseNotConfigured();}

let sqlClient=null, schemaReady=null;
function sql(){
 requireDatabase();
 if(!sqlClient)sqlClient=neon(process.env.DATABASE_URL);
 return sqlClient;
}
// Swap a legacy single-column PK for the composite (user_id, ...) PK.
// Idempotent: a no-op once the composite PK is in place. Callers must
// have removed/assigned NULL user_id rows first (PK columns are NOT NULL).
const compositePk=(table,cols)=>`
 DO $do$ DECLARE pk text; def text; BEGIN
  SELECT conname, pg_get_constraintdef(oid) INTO pk, def FROM pg_constraint
   WHERE conrelid='${table}'::regclass AND contype='p';
  IF pk IS NOT NULL AND def NOT LIKE '%(${cols})%' THEN
   EXECUTE format('ALTER TABLE ${table} DROP CONSTRAINT %I', pk);
   pk := NULL;
  END IF;
  IF pk IS NULL THEN
   ALTER TABLE ${table} ADD PRIMARY KEY (${cols});
  END IF;
 END $do$`;
async function ensureSchema(){
 if(!schemaReady){
  schemaReady=(async()=>{
   const q=sql();
   await q`CREATE TABLE IF NOT EXISTS users(
     id TEXT PRIMARY KEY, name TEXT NOT NULL, business TEXT NOT NULL,
     email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '',
     password_hash TEXT NOT NULL,
     merchant_id TEXT UNIQUE, api_key_hash TEXT DEFAULT '',
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS sessions(
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS payment_options(
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     id TEXT NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL,
     color TEXT NOT NULL, initials TEXT DEFAULT '', enabled BOOLEAN DEFAULT FALSE,
     custom BOOLEAN DEFAULT FALSE, sort INT DEFAULT 0, account TEXT DEFAULT '', instructions TEXT DEFAULT '', qr_image TEXT DEFAULT '', icon_image TEXT DEFAULT '', fee_percent DOUBLE PRECISION DEFAULT 0, fee_fixed INT DEFAULT 0,
     PRIMARY KEY(user_id,id))`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS account TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS qr_image TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS icon_image TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS fee_percent DOUBLE PRECISION DEFAULT 0`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS fee_fixed INT DEFAULT 0`;
   await q`CREATE TABLE IF NOT EXISTS settings(
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     key TEXT NOT NULL, value TEXT DEFAULT '',
     PRIMARY KEY(user_id,key))`;
   await q`CREATE TABLE IF NOT EXISTS payments(
     id TEXT PRIMARY KEY, user_id TEXT, order_id TEXT NOT NULL, amount INT NOT NULL,
     method TEXT NOT NULL, trxid TEXT UNIQUE NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',
     customer_name TEXT DEFAULT '', customer_phone TEXT DEFAULT '',
     customer_email TEXT DEFAULT '', return_url TEXT DEFAULT '',
     note TEXT DEFAULT '', verified_by TEXT DEFAULT '', fee INT DEFAULT 0, total INT DEFAULT 0,
     created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now())`;
   await q`ALTER TABLE payments ADD COLUMN IF NOT EXISTS fee INT DEFAULT 0`;
   await q`ALTER TABLE payments ADD COLUMN IF NOT EXISTS total INT DEFAULT 0`;
   // ---- v2.5.0 merchant migration (idempotent) ----
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS merchant_id TEXT`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS api_key_hash TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS user_id TEXT`;
   await q`ALTER TABLE settings ADD COLUMN IF NOT EXISTS user_id TEXT`;
   await q`ALTER TABLE payments ADD COLUMN IF NOT EXISTS user_id TEXT`;
   // Backfill merchant_id for existing users (derived from their uuid;
   // on the rare 40-bit collision fall back to the next uuid slice).
   const missing=await q`SELECT id FROM users
     WHERE merchant_id IS NULL OR merchant_id=''`;
   if(missing.length){
    const taken=new Set((await q`SELECT merchant_id FROM users
      WHERE merchant_id IS NOT NULL AND merchant_id<>''`).map(r=>r.merchant_id));
    for(const {id} of missing){
     const hex=String(id).replace(/-/g,'').toUpperCase();
     let mid=merchantIdFor(id);
     if(!mid||taken.has(mid))mid='HP-'+(hex.slice(10,20)||randomUUID().replace(/-/g,'').slice(0,10).toUpperCase());
     while(taken.has(mid))mid='HP-'+randomUUID().replace(/-/g,'').slice(0,10).toUpperCase();
     taken.add(mid);
     await q`UPDATE users SET merchant_id=${mid} WHERE id=${id}`;
    }
   }
   await q`CREATE UNIQUE INDEX IF NOT EXISTS users_merchant_id_key
     ON users(merchant_id)`;
   // Legacy global rows belong to the oldest user (the original owner
   // keeps his options/settings/payments). With no user at all there is
   // nobody to own them, so option/setting rows are dropped; payments
   // are kept unassigned rather than deleted.
   const oldest=await q`SELECT id FROM users
     ORDER BY created_at ASC, id ASC LIMIT 1`;
   if(oldest.length){
    const owner=oldest[0].id;
    await q`UPDATE payment_options SET user_id=${owner} WHERE user_id IS NULL`;
    await q`UPDATE settings SET user_id=${owner} WHERE user_id IS NULL`;
    await q`UPDATE payments SET user_id=${owner} WHERE user_id IS NULL`;
   }else{
    await q`DELETE FROM payment_options WHERE user_id IS NULL`;
    await q`DELETE FROM settings WHERE user_id IS NULL`;
   }
   await q.query(compositePk('payment_options','user_id, id'));
   await q.query(compositePk('settings','user_id, key'));
   await q`CREATE TABLE IF NOT EXISTS payment_links(
     id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name TEXT NOT NULL, amount INT NOT NULL, order_id TEXT NOT NULL, url TEXT NOT NULL,
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS visits(
     day DATE NOT NULL, visitor TEXT NOT NULL, path TEXT NOT NULL,
     hits INT DEFAULT 1, PRIMARY KEY(day,visitor,path))`;
   await q`ALTER TABLE payment_options ALTER COLUMN user_id SET NOT NULL`;
   await q`ALTER TABLE settings ALTER COLUMN user_id SET NOT NULL`;
   // ---- v2.10.0 batch (additive only; existing data untouched) ----
   // email verification, Google sign-in, merchant approval, per-
   // merchant webhook/return-hosts/unsigned-checkout control.
   const userCols=new Set((await q`SELECT column_name FROM information_schema.columns
     WHERE table_name='users'`).map(r=>r.column_name));
   const hadUnsigned=userCols.has('allow_unsigned_checkout');
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved'`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS webhook_url TEXT DEFAULT ''`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS webhook_secret TEXT DEFAULT ''`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS return_url_hosts TEXT DEFAULT ''`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_unsigned_checkout BOOLEAN DEFAULT FALSE`;
   await q`ALTER TABLE users ADD COLUMN IF NOT EXISTS signing_key TEXT DEFAULT ''`;
   await q`ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`;
   await q`CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_key
     ON users(google_sub) WHERE google_sub IS NOT NULL AND google_sub<>''`;
   await q`CREATE TABLE IF NOT EXISTS password_resets(
     token_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS email_verifications(
     token_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS orders(
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     order_id TEXT NOT NULL, amount INT NOT NULL,
     return_url TEXT DEFAULT '', customer_name TEXT DEFAULT '',
     customer_phone TEXT DEFAULT '', customer_email TEXT DEFAULT '',
     status TEXT NOT NULL DEFAULT 'created',
     created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now(),
     UNIQUE(user_id,order_id))`;
   // TrxID unique per merchant, not global: one merchant's TrxID must
   // not block another merchant's customer.
   await q.query(`DO $do$ DECLARE c text; BEGIN
     SELECT conname INTO c FROM pg_constraint
      WHERE conrelid='payments'::regclass AND contype='u'
        AND pg_get_constraintdef(oid) LIKE '%(trxid)%';
     IF c IS NOT NULL THEN EXECUTE format('ALTER TABLE payments DROP CONSTRAINT %I',c); END IF;
    END $do$`);
   await q`CREATE UNIQUE INDEX IF NOT EXISTS payments_user_trxid_key
     ON payments(user_id,trxid)`;
   if(!hadUnsigned){
    // Merchants that existed before this batch keep their current
    // (unsigned) integration working — e.g. Marketing Fest. New
    // merchants default to signed/API orders only; the legacy path
    // can be switched off per merchant in Admin → Settings.
    await q`UPDATE users SET allow_unsigned_checkout=TRUE`;
    // Move the legacy global webhook/return-host env config onto the
    // oldest merchant (the original owner) so only his payments use
    // it; other merchants never touch the global webhook.
    const owner=await q`SELECT id FROM users ORDER BY created_at ASC, id ASC LIMIT 1`;
    if(owner.length){
     if(process.env.WEBHOOK_URL)
      await q`UPDATE users SET webhook_url=${process.env.WEBHOOK_URL},
        webhook_secret=${process.env.WEBHOOK_SECRET||''}
        WHERE id=${owner[0].id} AND (webhook_url IS NULL OR webhook_url='')`;
     if(process.env.RETURN_URL_HOSTS)
      await q`UPDATE users SET return_url_hosts=${process.env.RETURN_URL_HOSTS}
        WHERE id=${owner[0].id} AND (return_url_hosts IS NULL OR return_url_hosts='')`;
    }
   }
  })().catch(e=>{schemaReady=null;throw e;});
 }
 return schemaReady;
}

export const isSuperAdminEmail=email=>
 (process.env.SUPER_ADMIN_EMAILS||'').split(',').map(e=>e.trim().toLowerCase())
  .filter(Boolean).includes(String(email||'').trim().toLowerCase());
const pub=u=>u?{id:u.id,name:u.name,business:u.business,email:u.email,
 phone:u.phone||'',merchantId:u.merchant_id||merchantIdFor(u.id)||'',
 hasApiKey:!!u.api_key_hash,status:u.status||'approved',
 emailVerified:!!u.email_verified_at,googleLinked:!!u.google_sub,
 isSuperAdmin:isSuperAdminEmail(u.email),mode:dbMode()}:null;
export {pub as publicUser};

export async function findUserByEmail(email){
 await ensureSchema();
 const r=await sql()`SELECT * FROM users WHERE email=${email}`;
 return r[0]||null;
}
export async function findUserByMerchantId(mid){
 const clean=normalizeMerchantId(mid);
 if(!clean)return null;
 await ensureSchema();
 const r=await sql()`SELECT * FROM users WHERE merchant_id=${clean}`;
 return r[0]||null;
}
// Seed a merchant's own default options (all disabled until setup) and
// settings. Safe to call repeatedly — existing rows are untouched.
export async function seedUserDefaults(userId,business=''){
 await ensureSchema();
 const q=sql();
 const queries=DEFAULT_OPTIONS.map((o,i)=>q`
   INSERT INTO payment_options(user_id,id,name,category,color,initials,enabled,custom,sort)
   VALUES(${userId},${o.id},${o.name},${o.category},${o.color},${o.initials},FALSE,FALSE,${i})
   ON CONFLICT(user_id,id) DO NOTHING`);
 const seed={...DEFAULT_SETTINGS,merchantName:business||''};
 for(const [k,v] of Object.entries(seed))
  queries.push(q`INSERT INTO settings(user_id,key,value) VALUES(${userId},${k},${v})
    ON CONFLICT(user_id,key) DO NOTHING`);
 await q.transaction(queries);
}
export async function createUser(u){
 await ensureSchema();
 let merchantId=merchantIdFor(u.id)||('HP-'+randomUUID().replace(/-/g,'').slice(0,10).toUpperCase());
 for(let attempt=0;;attempt++){
  try{
   const status=u.status||(isSuperAdminEmail(u.email)?'approved':'pending');
   await sql()`INSERT INTO users(id,name,business,email,phone,password_hash,merchant_id,status,google_sub,email_verified_at)
     VALUES(${u.id},${u.name},${u.business||''},${u.email},${u.phone||''},${u.passwordHash||null},${merchantId},${status},${u.googleSub||null},${u.emailVerifiedAt||null})`;
   break;
  }catch(e){
   // Only a merchant_id collision is retryable (email clash must surface).
   if(e?.code!=='23505'||attempt>=3||!/merchant_id/.test(e?.message||''))throw e;
   merchantId='HP-'+randomUUID().replace(/-/g,'').slice(0,10).toUpperCase();
  }
 }
 await seedUserDefaults(u.id,u.business||'');
 const row=await findUserByEmail(u.email);
 return pub(row||{...u,merchant_id:merchantId,api_key_hash:''});
}
// Generate/regenerate the secret API key. The plain key is returned
// ONCE; only its SHA-256 hash is stored, so it can never be shown again.
export async function rotateApiKey(userId){
 await ensureSchema();
 const apiKey='hp_live_'+randomBytes(24).toString('base64url');
 const hash=createHash('sha256').update(apiKey).digest('hex');
 const signingKey=deriveSigningKey(apiKey);
 const r=await sql()`UPDATE users SET api_key_hash=${hash},signing_key=${signingKey}
   WHERE id=${userId} RETURNING merchant_id`;
 if(!r.length)return null;
 return {apiKey,signingKey,merchantId:r[0].merchant_id};
}
export async function createSession(tokenHash,userId,expiresAt){
 await ensureSchema();
 await sql()`DELETE FROM sessions WHERE expires_at<=now()`; // housekeeping
 await sql()`INSERT INTO sessions(token_hash,user_id,expires_at)
   VALUES(${tokenHash},${userId},${expiresAt.toISOString()})`;
}
export async function userForSession(tokenHash){
 if(!tokenHash)return null;
 await ensureSchema();
 const r=await sql()`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
   WHERE s.token_hash=${tokenHash} AND s.expires_at>now()`;
 return pub(r[0]);
}
export async function deleteSession(tokenHash){
 if(!tokenHash)return;
 await ensureSchema();
 await sql()`DELETE FROM sessions WHERE token_hash=${tokenHash}`;
}
const mapOption=o=>({id:o.id,name:o.name,category:o.category,color:o.color,
 initials:o.initials||'',enabled:!!o.enabled,custom:!!o.custom,
 account:o.account||'',instructions:o.instructions||'',
 qrImage:o.qr_image||'',iconImage:o.icon_image||'',
 feePercent:Number(o.fee_percent)||0,feeFixed:Number(o.fee_fixed)||0});
export async function getOptions(userId){
 if(!userId)return [];
 await ensureSchema();
 const q=sql();
 await q.transaction(DEFAULT_OPTIONS.map((o,i)=>q`
   INSERT INTO payment_options(user_id,id,name,category,color,initials,enabled,custom,sort)
   VALUES(${userId},${o.id},${o.name},${o.category},${o.color},${o.initials},FALSE,FALSE,${100+i})
   ON CONFLICT(user_id,id) DO NOTHING`));
 let r=await q`SELECT id,name,category,color,initials,enabled,custom,
   account,instructions,qr_image,icon_image,fee_percent,fee_fixed
   FROM payment_options WHERE user_id=${userId} ORDER BY sort,id`;
 if(!r.length){
  // First read for a merchant with no options yet (e.g. account made
  // before v2.5.0): seed the disabled defaults, then read again.
  const u=await q`SELECT business FROM users WHERE id=${userId}`;
  if(!u.length)return [];
  await seedUserDefaults(userId,u[0].business);
  r=await q`SELECT id,name,category,color,initials,enabled,custom,
    account,instructions,qr_image,icon_image,fee_percent,fee_fixed
    FROM payment_options WHERE user_id=${userId} ORDER BY sort,id`;
 }
 return r.map(o=>normalizeOptionCategory(mapOption(o)));
}
export async function replaceOptions(userId,options){
 await ensureSchema();
 const q=sql();
 // One transaction (single round-trip), scoped to this merchant only:
 // a failure can never leave the table deleted/half-written, and other
 // merchants' options are never touched.
 const queries=[q`DELETE FROM payment_options WHERE user_id=${userId}`];
 options.forEach((o,i)=>{
  queries.push(q`INSERT INTO payment_options(user_id,id,name,category,color,initials,enabled,custom,sort,account,instructions,qr_image,icon_image,fee_percent,fee_fixed)
    VALUES(${userId},${o.id},${o.name},${o.category},${o.color},${o.initials||''},${!!o.enabled},${!!o.custom},${i},${o.account||''},${o.instructions||''},${o.qrImage||''},${o.iconImage||''},${Number(o.feePercent)||0},${Math.round(Number(o.feeFixed)||0)})`);
 });
 await q.transaction(queries);
 return getOptions(userId);
}

// ---- checkout payments (pending → verified/rejected by admin) ----
const pubPayment=r=>r?{id:r.id,orderId:r.order_id,amount:r.amount,
 fee:Number(r.fee)||0,total:Number(r.total)||r.amount,
 method:r.method,trxid:r.trxid,status:r.status,
 customerName:r.customer_name||'',customerPhone:r.customer_phone||'',
 customerEmail:r.customer_email||'',returnUrl:r.return_url||'',
 note:r.note||'',verifiedBy:r.verified_by||'',
 createdAt:r.created_at,updatedAt:r.updated_at}:null;
export async function findPaymentByTrxId(trxid,userId){
 await ensureSchema();
 const r=userId
  ?await sql()`SELECT * FROM payments WHERE trxid=${trxid} AND user_id=${userId}`
  :await sql()`SELECT * FROM payments WHERE trxid=${trxid}`;
 return pubPayment(r[0]);
}
export async function createPayment(pay){
 await ensureSchema();
 await sql()`INSERT INTO payments(id,user_id,order_id,amount,method,trxid,status,fee,total,
   customer_name,customer_phone,customer_email,return_url)
  VALUES(${pay.id},${pay.userId||null},${pay.orderId},${pay.amount},${pay.method},${pay.trxid},'pending',${pay.fee||0},${pay.total||pay.amount},
   ${pay.customerName||''},${pay.customerPhone||''},${pay.customerEmail||''},${pay.returnUrl||''})`;
 return findPaymentById(pay.id);
}
export async function findPaymentById(id,userId){
 await ensureSchema();
 const r=userId
  ?await sql()`SELECT * FROM payments WHERE id=${id} AND user_id=${userId}`
  :await sql()`SELECT * FROM payments WHERE id=${id}`;
 return pubPayment(r[0]);
}
export async function findPaymentByOrder(orderId,userId){
 await ensureSchema();
 const r=userId
  ?await sql()`SELECT * FROM payments WHERE order_id=${orderId} AND user_id=${userId}
     ORDER BY created_at DESC LIMIT 1`
  :await sql()`SELECT * FROM payments WHERE order_id=${orderId}
     ORDER BY created_at DESC LIMIT 1`;
 return pubPayment(r[0]);
}
export async function listPayments(userId,limit=100){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments WHERE user_id=${userId}
   ORDER BY created_at DESC LIMIT ${limit}`;
 return r.map(pubPayment);
}
export async function deletePayment(userId,id){
 await ensureSchema();
 const r=await sql()`DELETE FROM payments WHERE id=${id} AND user_id=${userId} RETURNING id`;
 return r.length>0;
}
export async function setPaymentStatus(id,status,verifiedBy,note='',userId){
 await ensureSchema();
 const r=userId
  ?await sql()`UPDATE payments SET status=${status},verified_by=${verifiedBy},
     note=${note},updated_at=now() WHERE id=${id} AND user_id=${userId} RETURNING *`
  :await sql()`UPDATE payments SET status=${status},verified_by=${verifiedBy},
     note=${note},updated_at=now() WHERE id=${id} RETURNING *`;
 return pubPayment(r[0]);
}

// ---- site settings (merchant/support/default returnUrl), per merchant ----
export const DEFAULT_SETTINGS={merchantName:'',merchantLogo:'',
 supportPhone:'',supportEmail:'',defaultReturnUrl:'',
 // Per-merchant checkout branding: the checkout looks like the
 // merchant's own page (e.g. Marketing Fest), Hasan Pay stays small
 // ("Powered by") and can be hidden. Branding comes from merchant id,
 // never from the host — a future pay.<merchant-domain> subdomain
 // runs the same code with no change.
 brandColor:'',hidePoweredBy:''};
export async function getSettings(userId){
 if(!userId)return {...DEFAULT_SETTINGS};
 await ensureSchema();
 const q=sql();
 let r=await q`SELECT key,value FROM settings WHERE user_id=${userId}`;
 if(!r.length){
  const u=await q`SELECT business FROM users WHERE id=${userId}`;
  if(u.length){
   await seedUserDefaults(userId,u[0].business);
   r=await q`SELECT key,value FROM settings WHERE user_id=${userId}`;
  }
 }
 const out={...DEFAULT_SETTINGS};
 for(const row of r)if(row.key in out)out[row.key]=row.value;
 if(!out.merchantName){
  // Legacy account whose settings never stored a name: the effective
  // merchant name is the account business name — surface it in
  // Settings/checkout instead of showing a blank/stale placeholder.
  const u=await q`SELECT business FROM users WHERE id=${userId}`;
  if(u.length)out.merchantName=u[0].business||'';
 }
 return out;
}
export async function saveSettings(userId,patch){
 const clean={};
 for(const k of Object.keys(DEFAULT_SETTINGS))
  if(typeof patch?.[k]==='string')
   clean[k]=k==='merchantLogo'?patch[k].trim().slice(0,700000):patch[k].trim().slice(0,300);
 await ensureSchema();
 for(const [k,v] of Object.entries(clean))
  await sql()`INSERT INTO settings(user_id,key,value) VALUES(${userId},${k},${v})
    ON CONFLICT(user_id,key) DO UPDATE SET value=${v}`;
 // Keep users.business in sync with the Settings merchant name, so
 // every fallback that reads the account row (options/settings API
 // merchant.business, admin sidebar, new payment links) shows the
 // current name — never the signup-time one.
 if(clean.merchantName)
  await sql()`UPDATE users SET business=${clean.merchantName} WHERE id=${userId}`;
 return getSettings(userId);
}

// ---- payment links (saved in DB per merchant — never vanish on refresh) ----
const pubLink=r=>r?{id:r.id,name:r.name,amount:r.amount,orderId:r.order_id,url:r.url,createdAt:r.created_at}:null;
export async function listLinks(userId){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payment_links WHERE user_id=${userId} ORDER BY created_at DESC`;
 return r.map(pubLink);
}
export async function createLink(userId,{name,amount,orderId,url}){
 await ensureSchema();
 const id=randomUUID();
 const r=await sql()`INSERT INTO payment_links(id,user_id,name,amount,order_id,url)
  VALUES(${id},${userId},${name},${amount},${orderId},${url}) RETURNING *`;
 return pubLink(r[0]);
}
export async function findLinkByOrder(userId,orderId){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payment_links
   WHERE user_id=${userId} AND order_id=${orderId} LIMIT 1`;
 return pubLink(r[0]);
}
export async function deleteLink(userId,id){
 await ensureSchema();
 const r=await sql()`DELETE FROM payment_links WHERE id=${id} AND user_id=${userId} RETURNING id`;
 return r.length>0;
}


// ---- Visitor stats (v2.7.7): one row per visitor per path per day
// (Asia/Dhaka). Visitor id is a random browser id, no personal data.
export async function recordVisit(visitor,path){
 await ensureSchema();
 const v=String(visitor||'').slice(0,64), p=String(path||'/').slice(0,80);
 if(!v)return;
 await sql()`INSERT INTO visits(day,visitor,path,hits)
  VALUES((now() AT TIME ZONE 'Asia/Dhaka')::date,${v},${p},1)
  ON CONFLICT(day,visitor,path) DO UPDATE SET hits=visits.hits+1`;
}
export async function visitStats(){
 await ensureSchema(); const q=sql();
 const today=(await q`SELECT COUNT(DISTINCT visitor)::int n FROM visits
  WHERE day=(now() AT TIME ZONE 'Asia/Dhaka')::date`)[0]?.n||0;
 const total=(await q`SELECT COUNT(DISTINCT visitor)::int n FROM visits`)[0]?.n||0;
 const checkoutToday=(await q`SELECT COUNT(DISTINCT visitor)::int n FROM visits
  WHERE day=(now() AT TIME ZONE 'Asia/Dhaka')::date AND path LIKE '/checkout%'`)[0]?.n||0;
 const last7=await q`SELECT day::text d, COUNT(DISTINCT visitor)::int n FROM visits
  WHERE day>(now() AT TIME ZONE 'Asia/Dhaka')::date-7 GROUP BY day ORDER BY day`;
 return {today,total,checkoutToday,last7};
}


// ---- invoice (v2.7.8): payment + merchant display from Settings
export async function getInvoice(id){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments WHERE id=${id}`;
 if(!r.length)return null;
 const pay=pubPayment(r[0]);
 const settings=r[0].user_id?await getSettings(r[0].user_id):{...DEFAULT_SETTINGS};
 return {payment:pay,merchant:{name:settings.merchantName||'',logo:settings.merchantLogo||'',
  supportPhone:settings.supportPhone||'',supportEmail:settings.supportEmail||''}};
}

// ---- v2.10.0: auth tokens, Google, approval, per-merchant security ----
export async function findUserByGoogleSub(sub){
 if(!sub)return null;
 await ensureSchema();
 const r=await sql()`SELECT * FROM users WHERE google_sub=${sub}`;
 return r[0]||null;
}
export async function findUserByApiKeyHash(hash){
 if(!hash)return null;
 await ensureSchema();
 const r=await sql()`SELECT * FROM users WHERE api_key_hash=${hash}`;
 return r[0]||null;
}
export async function linkGoogleSub(userId,sub){
 await ensureSchema();
 const r=await sql()`UPDATE users SET google_sub=${sub},
   email_verified_at=COALESCE(email_verified_at,now())
   WHERE id=${userId} RETURNING *`;
 return pub(r[0]);
}
export async function setEmailVerified(userId){
 await ensureSchema();
 await sql()`UPDATE users SET email_verified_at=COALESCE(email_verified_at,now())
   WHERE id=${userId}`;
}
export async function updatePasswordHash(userId,hash){
 await ensureSchema();
 await sql()`UPDATE users SET password_hash=${hash} WHERE id=${userId}`;
}
export async function deleteAllSessions(userId){
 await ensureSchema();
 await sql()`DELETE FROM sessions WHERE user_id=${userId}`;
}
const tokenHashOf=t=>createHash('sha256').update(t).digest('hex');
async function createAuthToken(table,userId,ttlMs){
 await ensureSchema();
 const token=randomBytes(32).toString('base64url');
 const expires=new Date(Date.now()+ttlMs);
 // table name is an internal constant, never user input.
 await sql().query(
  `INSERT INTO ${table}(token_hash,user_id,expires_at) VALUES($1,$2,$3)`,
  [tokenHashOf(token),userId,expires.toISOString()]);
 return token;
}
async function consumeAuthToken(table,token){
 if(!token)return null;
 await ensureSchema();
 const r=await sql().query(
  `UPDATE ${table} SET used_at=now()
    WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now()
    RETURNING user_id`,[tokenHashOf(String(token))]);
 return r[0]?.user_id||null;
}
export const createPasswordReset=userId=>createAuthToken('password_resets',userId,60*60e3);
export const consumePasswordReset=token=>consumeAuthToken('password_resets',token);
export const createEmailVerification=userId=>createAuthToken('email_verifications',userId,24*3600e3);
export const consumeEmailVerification=token=>consumeAuthToken('email_verifications',token);

// Per-merchant security settings. The webhook secret is write-only:
// it is never returned to the browser (only hasWebhookSecret).
export async function getMerchantSecurity(userId){
 await ensureSchema();
 const r=await sql()`SELECT webhook_url,webhook_secret,return_url_hosts,
   allow_unsigned_checkout FROM users WHERE id=${userId}`;
 if(!r.length)return null;
 return {webhookUrl:r[0].webhook_url||'',hasWebhookSecret:!!r[0].webhook_secret,
  returnUrlHosts:r[0].return_url_hosts||'',
  allowUnsignedCheckout:!!r[0].allow_unsigned_checkout};
}
export async function saveMerchantSecurity(userId,patch={}){
 await ensureSchema();
 const cur=await sql()`SELECT webhook_url,webhook_secret,return_url_hosts,
   allow_unsigned_checkout FROM users WHERE id=${userId}`;
 if(!cur.length)return null;
 const webhookUrl=typeof patch.webhookUrl==='string'?patch.webhookUrl.trim().slice(0,300):cur[0].webhook_url||'';
 let webhookSecret=cur[0].webhook_secret||'';
 if(patch.clearWebhookSecret)webhookSecret='';
 else if(typeof patch.webhookSecret==='string'&&patch.webhookSecret.trim())
  webhookSecret=patch.webhookSecret.trim().slice(0,300);
 const returnUrlHosts=typeof patch.returnUrlHosts==='string'
  ?patch.returnUrlHosts.trim().toLowerCase().slice(0,500):cur[0].return_url_hosts||'';
 const allowUnsigned=typeof patch.allowUnsignedCheckout==='boolean'
  ?patch.allowUnsignedCheckout:!!cur[0].allow_unsigned_checkout;
 await sql()`UPDATE users SET webhook_url=${webhookUrl},webhook_secret=${webhookSecret},
   return_url_hosts=${returnUrlHosts},allow_unsigned_checkout=${allowUnsigned}
   WHERE id=${userId}`;
 return getMerchantSecurity(userId);
}
// Where does this merchant's webhook go? Only his own URL+secret.
// The legacy global env webhook is a fallback for the oldest merchant
// (original owner, e.g. Marketing Fest) and nobody else — another
// merchant's customer data must never reach the global webhook.
export async function merchantWebhookTarget(userId){
 if(!userId)return null;
 await ensureSchema();
 const r=await sql()`SELECT webhook_url,webhook_secret FROM users WHERE id=${userId}`;
 if(r[0]?.webhook_url&&r[0]?.webhook_secret)
  return {url:r[0].webhook_url,secret:r[0].webhook_secret};
 if(process.env.WEBHOOK_URL&&process.env.WEBHOOK_SECRET){
  const oldest=await sql()`SELECT id FROM users ORDER BY created_at ASC, id ASC LIMIT 1`;
  if(oldest[0]?.id===userId)
   return {url:process.env.WEBHOOK_URL,secret:process.env.WEBHOOK_SECRET};
 }
 return null;
}
export async function listMerchants(){
 await ensureSchema();
 const r=await sql()`SELECT * FROM users ORDER BY created_at DESC LIMIT 200`;
 return r.map(u=>({...pub(u),createdAt:u.created_at}));
}
export async function setMerchantStatus(id,status){
 await ensureSchema();
 const r=await sql()`UPDATE users SET status=${status} WHERE id=${id} RETURNING *`;
 return pub(r[0]);
}
// API-created orders: amount is stored server-side, so the payer
// cannot tamper with it in the checkout URL.
const pubOrder=r=>r?{id:r.id,orderId:r.order_id,amount:r.amount,
 returnUrl:r.return_url||'',status:r.status,createdAt:r.created_at}:null;
export async function createOrder(userId,o){
 await ensureSchema();
 const r=await sql()`INSERT INTO orders(id,user_id,order_id,amount,return_url,
   customer_name,customer_phone,customer_email)
  VALUES(${randomUUID()},${userId},${o.orderId},${o.amount},${o.returnUrl||''},
   ${o.customerName||''},${o.customerPhone||''},${o.customerEmail||''})
  ON CONFLICT(user_id,order_id) DO NOTHING RETURNING *`;
 if(r.length)return {order:pubOrder(r[0]),created:true};
 const existing=await findOrder(userId,o.orderId);
 return {order:existing,created:false,
  conflict:!!existing&&existing.amount!==o.amount};
}
export async function findOrder(userId,orderId){
 await ensureSchema();
 const r=await sql()`SELECT * FROM orders WHERE user_id=${userId} AND order_id=${orderId} LIMIT 1`;
 return pubOrder(r[0]);
}
