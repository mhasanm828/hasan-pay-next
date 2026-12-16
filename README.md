# Hasan Pay — Self-hosted Payment Automation (TEST MODE)

বাংলাদেশের মোবাইল ব্যাংকিং (bKash, Nagad, Rocket, Upay)-এর জন্য payment link,
invoice, transaction tracking ও webhook automation-এর **কার্যকর প্রোটোটাইপ**।
Marketing Fest-এর রেজিস্ট্রেশন ও স্টল বুকিং পেমেন্ট অটোমেশনের জন্য তৈরি।

> ⚠️ **Test mode only — এখানে আসল টাকা লেনদেন হয় না।**
> আসল পেমেন্ট নিতে bKash/Nagad **merchant API** অথবা লাইসেন্সপ্রাপ্ত গেটওয়ে
> (SSLCommerz / PortPos ইত্যাদি) লাগবে। কোনো আসল API key এই রেপোতে নেই।

## Pages

| Route | কী আছে |
|---|---|
| `/` | Landing — features, gateways, how it works, Developer API |
| `/admin` | Dashboard, Transactions (search/filter), Payment Links, Invoices, Payment Options (add/edit/delete custom, enable/disable — সার্ভারে সেভ, সব checkout-এ সঙ্গে সঙ্গে কার্যকর), Brands, Customers, Reports, API & Settings (demo data) |
| `/checkout?amount=2500&order=STALL-001` | SSLCommerz-ধাঁচের test checkout — merchant/amount, One Tap/QR banner (demo), Card/Mobile/Net/More tab, method grid, TrxID যাচাই। কার্ড নম্বর/PIN/OTP কখনো চাওয়া হয় না |
| `/signup` | Merchant sign-up (নাম, ব্যবসা, email, মোবাইল, password strength) — server-side account, যেকোনো ডিভাইসে login |
| `/login` | Merchant login (remember me, show/hide password, demo account) — `/admin` login ছাড়া খোলে না |
| `POST /api/checkout/submit` | Hosted checkout submit — pending save + return redirect |
| `GET /api/payments/status?orderId=` | Payment status (main site confirm-এর জন্য) |
| `POST /api/payments` | Test TrxID verification API (legacy) |
| `GET /api/payments` | Health/mode check |

Test TrxID: `DEMO1234` অথবা `TEST` দিয়ে শুরু যেকোনো 8–16 অক্ষরের কোড।
একই TrxID দ্বিতীয়বার ব্যবহার করলে `409 duplicate_trxid` আসবে।

## Auth + Database (v1.3.0)

- **Server-side login:** password **scrypt hash** আকারে থাকে (plain text নয়),
  session **httpOnly cookie**-তে। Sign-up করা account যেকোনো ফোন/ব্রাউজারে
  login হবে। Auth endpoint-এ rate limit আছে।
- **Payment Options সার্ভারে:** admin Nagad disable করলে **সব customer-এর
  checkout** থেকে Nagad লুকিয়ে যাবে।
- **Demo account** এক ক্লিকে ঢোকা যায়, কিন্তু demo থেকে option বদলানো যায় না।
- Forgot password এখনো placeholder (email পাঠানো হয় না) — production-এ
  email reset বসাতে হবে।

### Database বসানো (Neon free + Vercel) — Hasan-এর জন্য ধাপে ধাপে

1. https://neon.tech -এ free account খুলুন → **New Project** (নাম: `hasan-pay`)।
2. Project তৈরি হলে **Connection string** কপি করুন
   (`postgresql://...?sslmode=require` ধরনের লম্বা লেখা)।
3. Vercel-এ এই repo-র project খুলুন → **Settings → Environment Variables** →
   Name: `DATABASE_URL`, Value: কপি করা connection string → **Save**।
4. Vercel-এ **Deployments → সর্বশেষটা → Redeploy** করুন।
5. Site খুলে sign up করুন, তারপর admin sidebar-এ **"Database ✓"** লেখা
   দেখলেই বুঝবেন database চালু। Table (`users`, `sessions`,
   `payment_options`) নিজে নিজে তৈরি হয়ে যাবে — আলাদা কিছু করতে হবে না।

> ⚠️ `DATABASE_URL` না বসালে site চলবে **demo-memory** mode-এ: login/options
> কাজ করবে কিন্তু server restart হলে data মুছে যাবে। Admin sidebar-এ mode
> লেখা থাকে। Connection string কখনো GitHub/chat-এ শেয়ার করবেন না।

## Run locally

```bash
npm install
npm run dev        # http://localhost:3100
npm test           # validation unit tests (node --test)
npm run build      # production build
npm run check      # tests + build
```

Node.js ≥ 20 লাগবে।

## Deploy (Vercel)

1. Vercel-এ এই GitHub repo import করুন — framework preset **Next.js** অটো ধরা পড়বে।
2. Environment variable বসান: `DATABASE_URL` (Neon connection string —
   উপরের ধাপ দেখুন) আর ঐচ্ছিক `NEXT_PUBLIC_SITE_URL=https://your-domain`।
3. Deploy করুন। `DATABASE_URL` ছাড়াও deploy ভাঙবে না (demo-memory mode),
   তবে আসল ব্যবহারের জন্য database অবশ্যই বসাতে হবে।

## API

```http
POST /api/payments
Content-Type: application/json

{ "amount": 2500, "method": "bKash", "trxid": "TEST1234", "orderId": "STALL-001" }
```

সফল হলে `200 { "mode":"test", "status":"paid", ... }`।
ভুল ইনপুটে machine-readable `code` সহ error আসে:
`invalid_amount` / `invalid_method` / `invalid_trxid` / `duplicate_trxid` /
`rate_limited` (429) / `too_large` (413) / `invalid_content_type` (415)।
Amount অবশ্যই পূর্ণ সংখ্যা, ৳1–৳500,000।

## Quality & security

- Security headers: CSP, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy,
  Permissions-Policy, HSTS (`next.config.mjs`)।
- API: content-type/size check, input validation, per-IP rate limit (demo,
  in-memory), `Cache-Control: no-store`, duplicate-TrxID guard।
- Accessibility: skip link, labelled forms, `aria-invalid`/live regions,
  radio-group method picker, switch toggles, focus-visible, reduced-motion।
- SEO: metadata + Open Graph/Twitter, canonical, `robots.txt`, `sitemap.xml`,
  web manifest, favicon।
- States: custom 404, error boundary, loading spinner, empty-search state।

## Production-এ যেতে যা লাগবে

1. bKash/Nagad merchant API অথবা লাইসেন্সপ্রাপ্ত গেটওয়ের চুক্তি।
2. `DATABASE_URL` বসানো (auth + options-এর জন্য তৈরি), এরপর transactions,
   payment links, webhook log-ও database-এ নেওয়া (এখন demo data)।
3. Signed webhook delivery + retry, audit log, refund flow।
4. Rate limit ও duplicate-check database/Redis-এ নেওয়া (এখন in-memory demo)।

## Note on origin

Admin কাঠামো PipraPay-এর ধারণা থেকে অনুপ্রাণিত, কিন্তু **সব কোড নিজস্ব original**
— PipraPay-এর (AGPL-3.0 PHP) কোনো কোড কপি করা হয়নি।

© 2026 Md Hasan Mahmud · Test Mode — no real transactions

## Marketing Fest integration

Hosted checkout flow (redirect → options/TrxID → pending → return):
[`docs/MARKETING_FEST_INTEGRATION.md`](docs/MARKETING_FEST_INTEGRATION.md) ·
যেকোনো website-এর জন্য: [`docs/GENERIC_INTEGRATION.md`](docs/GENERIC_INTEGRATION.md)
