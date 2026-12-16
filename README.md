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
| `/admin` | Dashboard, Transactions (search/filter), Payment Links, Invoices, Payment Options (add/edit/delete custom, enable/disable — checkout-এ সঙ্গে সঙ্গে প্রতিফলিত, localStorage demo), Brands, Customers, Reports, API & Settings (demo data) |
| `/checkout?amount=2500&order=STALL-001` | SSLCommerz-ধাঁচের test checkout — merchant/amount, One Tap/QR banner (demo), Card/Mobile/Net/More tab, method grid, TrxID যাচাই। কার্ড নম্বর/PIN/OTP কখনো চাওয়া হয় না |
| `/signup` | Merchant sign-up (নাম, ব্যবসা, email, মোবাইল, password strength) — demo auth |
| `/login` | Merchant login (remember me, show/hide password, demo account) — `/admin` login ছাড়া খোলে না |
| `POST /api/payments` | Test TrxID verification API |
| `GET /api/payments` | Health/mode check |

Test TrxID: `DEMO1234` অথবা `TEST` দিয়ে শুরু যেকোনো 8–16 অক্ষরের কোড।
একই TrxID দ্বিতীয়বার ব্যবহার করলে `409 duplicate_trxid` আসবে।

## Auth (demo / test mode)

- Sign-up account শুধু **এই ব্রাউজারের localStorage**-এ থাকে; password plain text-এ
  নয়, salted SHA-256 hash আকারে। অন্য ডিভাইসে সেই account কাজ করবে না।
- Login-এ **Demo account** বাটনও আছে — এক ক্লিকে ড্যাশবোর্ড দেখা যায়।
- Forgot password test mode-এ email পাঠায় না (placeholder, পেজেই লেখা আছে)।
- Production-এর আগে অবশ্যই server-side auth + database (bcrypt/argon2,
  httpOnly session cookie, email verification/reset) বসাতে হবে।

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
2. (ঐচ্ছিক) Environment variable বসান: `NEXT_PUBLIC_SITE_URL=https://your-domain`
   — OG image, canonical, sitemap-এর URL ঠিক থাকবে। `.env.example` দেখুন।
3. Deploy করুন। কোনো secret লাগে না (test mode)।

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
2. আসল authentication (hashed password/session), database (transactions,
   payment links, webhook log)।
3. Signed webhook delivery + retry, audit log, refund flow।
4. Rate limit ও duplicate-check database/Redis-এ নেওয়া (এখন in-memory demo)।

## Note on origin

Admin কাঠামো PipraPay-এর ধারণা থেকে অনুপ্রাণিত, কিন্তু **সব কোড নিজস্ব original**
— PipraPay-এর (AGPL-3.0 PHP) কোনো কোড কপি করা হয়নি।

© 2026 Md Hasan Mahmud · Test Mode — no real transactions
