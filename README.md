# Hasan Pay — Self-hosted Hosted Checkout

বাংলাদেশের মোবাইল ব্যাংকিং (bKash, Nagad, Rocket, Upay, Bangla QR ইত্যাদি)-এর
জন্য PipraPay-ধাঁচের hosted checkout: মূল ওয়েবসাইটের ফর্ম থেকে customer
redirect হয়ে এখানে আসে, পেমেন্ট option বেছে ধাপে ধাপে নির্দেশনা দেখে
নিজের app-এ পেমেন্ট করে TrxID জমা দেয়, তারপর মূল ওয়েবসাইটে ফিরে যায়
(`status=pending`)। মূল ওয়েবসাইট verify করে registration confirm করে।

> **কোনো demo data নেই।** Login, payment options, settings আর জমা হওয়া
> পেমেন্ট — সবই আসল database (Neon Postgres)-এ থাকে।
> `DATABASE_URL` না বসালে site পরিষ্কার setup error দেখাবে, demo চলবে না।
> কার্ড নম্বর, PIN, OTP বা password এই সাইটে কখনো চাওয়া হয় না।

## Pages

| Route | কী আছে |
|---|---|
| `/` | Landing — features, gateways, how it works, integration |
| `/signup` | Merchant sign-up — account database-এ সেভ, যেকোনো ডিভাইসে login |
| `/login` | Merchant login — `/admin` login ছাড়া খোলে না |
| `/admin` | Dashboard (আসল পেমেন্ট থেকে হিসাব), Transactions, Payment Links, Invoices, Payment Options (add/edit/delete, enable/disable, নম্বর/QR/icon/steps), Brands, Customers, Reports, Settings |
| `/checkout?amount=999&orderId=REG-123&mid=HP-XXXXXXXXXX&merchant=Marketing+Fest&returnUrl=https://...` | Hosted checkout — Card/Mobile Banking/Net Banking/More tab, method grid, ধাপে ধাপে নির্দেশনা, Bangla QR, TrxID submit → pending → returnUrl redirect |
| `POST /api/checkout/submit` | পেমেন্ট pending হিসেবে database-এ সেভ + return redirect |
| `GET /api/payments/status?orderId=` | Payment status (মূল সাইটের confirm-এর জন্য) |
| `GET /api/payments` | API নির্দেশনা |

খালি অবস্থায় সব জায়গায় empty state দেখায় — ভুয়া transaction/customer/আয়
কোথাও বসানো নেই। Payment option-এর নামগুলো default তালিকায় থাকে, কিন্তু
প্রতিটার পেমেন্ট নম্বর, QR ছবি, icon আর নির্দেশনা Admin Panel থেকে বসাতে
হবে; নম্বর/QR না বসানো option দিয়ে পেমেন্ট জমা দেওয়া যাবে না।

## Database সেটআপ (Neon free + Vercel) — ধাপে ধাপে

1. https://neon.tech -এ free account খুলুন (GitHub/Google দিয়ে login করা যায়)।
2. **New Project** → নাম দিন `hasan-pay` → **Create**।
3. Project তৈরি হলে **Connection string** দেখাবে
   (`postgresql://...?sslmode=require` ধরনের লম্বা লেখা) — **Copy** করুন।
   এটাই আপনার `DATABASE_URL`। কাউকে/কোথাও শেয়ার করবেন না।
4. Vercel-এ এই repo-র project খুলুন → **Settings → Environment Variables**।
5. Name: `DATABASE_URL`, Value: কপি করা connection string → **Save**।
6. **Deployments → সর্বশেষটা → Redeploy** করুন।
7. Site খুলে **Sign Up** করুন — account database-এ তৈরি হবে। Admin
   sidebar-এ **"Database ✓"** দেখলেই বুঝবেন সব ঠিক আছে।
   Table (`users`, `sessions`, `payment_options`, `payments`, `settings`)
   নিজে নিজে তৈরি হয়ে যাবে — আলাদা কিছু করতে হবে না।
8. Admin Panel → **Payment Options**-এ গিয়ে প্রতিটা method-এর আসল
   পেমেন্ট নম্বর, Bangla QR ছবি আর icon বসান; যেগুলো ব্যবহার করবেন না
   সেগুলো **Disable** করে দিন।
9. Admin Panel → **Settings**-এ merchant নাম, support নম্বর আর মূল
   ওয়েবসাইটের default return URL বসান।

`DATABASE_URL` ছাড়া login/signup/checkout/admin — সব জায়গায়
"Database সেটআপ হয়নি" error দেখাবে। এটাই স্বাভাবিক; উপরের ধাপ শেষ
করলেই চলবে।

ঐচ্ছিক env: `NEXT_PUBLIC_SITE_URL` (নিজের domain),
`RETURN_URL_HOSTS` (শুধু অনুমোদিত return host),
`WEBHOOK_URL` + `WEBHOOK_SECRET` (মূল সাইটে webhook)।
দেখুন `.env.example`।

## Auth

- Password **scrypt hash** আকারে database-এ থাকে (plain text নয়),
  session **httpOnly cookie**-তে; শুধু token-এর hash সেভ হয়।
- Auth endpoint-এ rate limit আছে।
- Forgot password (email reset) এখনো চালু হয়নি — password ভুলে গেলে
  database থেকে user মুছে নতুন করে sign up করতে হবে।

## Run locally

```bash
npm install
# .env.local ফাইলে DATABASE_URL=... বসান (Neon connection string)
npm run dev        # http://localhost:3100
npm test           # unit tests (node --test)
npm run build      # production build
npm run check      # tests + build
```

Node.js ≥ 20 লাগবে।

## Deploy (Vercel)

1. Vercel-এ এই GitHub repo import করুন — framework preset **Next.js**
   অটো ধরা পড়বে।
2. উপরের ধাপে `DATABASE_URL` বসান।
3. Deploy করুন, Sign Up করে admin-এ ঢুকুন, payment option-গুলোর
   নম্বর/QR বসান।

## Integration (মূল ওয়েবসাইট থেকে)

ফর্ম পূরণের পর customer-কে redirect করুন:

```
https://your-pay-domain/checkout?amount=999&orderId=REG-123&mid=HP-XXXXXXXXXX
  &merchant=Marketing%20Fest
  &returnUrl=https://marketing-fest.bmcollege.site/payment-return
  &name=...&phone=...&email=...
```

পেমেন্ট জমা হলে customer ফিরবে
`returnUrl?status=pending&orderId=REG-123&paymentId=...` — মূল সাইট
"অপেক্ষা করুন, verify করে জানানো হবে" দেখাবে, TrxID verify করে confirm
করবে। বিস্তারিত: [`docs/MARKETING_FEST_INTEGRATION.md`](docs/MARKETING_FEST_INTEGRATION.md) ·
যেকোনো website: [`docs/GENERIC_INTEGRATION.md`](docs/GENERIC_INTEGRATION.md)

## Quality & security

- Security headers: CSP, `X-Frame-Options: DENY`, `nosniff`,
  Referrer-Policy, Permissions-Policy, HSTS (`next.config.mjs`)।
- API: content-type/size check, input validation, rate limit,
  `Cache-Control: no-store`, duplicate-TrxID guard (database unique)।
- Accessibility: skip link, labelled forms, `aria-invalid`/live regions,
  radio-group method picker, switch toggles, focus-visible, reduced-motion।
- SEO: metadata + Open Graph/Twitter, canonical, `robots.txt`,
  `sitemap.xml`, web manifest, favicon।
- States: custom 404, error boundary, loading, empty states,
  database-setup error state।

## Note on origin

Admin কাঠামো PipraPay-এর ধারণা থেকে অনুপ্রাণিত, কিন্তু **সব কোড নিজস্ব
original** — PipraPay-এর (AGPL-3.0 PHP) কোনো কোড কপি করা হয়নি।

© 2026 Md Hasan Mahmud
