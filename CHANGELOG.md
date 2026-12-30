# Changelog

## 2.11.0
- Email verification fix: link খুললেই token খরচ হতো (double-effect/prefetch-এ "মেয়াদোত্তীর্ণ বা আগেই ব্যবহৃত" দেখাত) — এখন professional confirmation page, "Email verify করুন" button-এ click করলেই verify; success/error/missing-token state, double-click guard
- Professional Gmail-safe email template (verify + password reset): table layout, সব inline CSS, preheader, branded header, নামসহ greeting, মেয়াদের badge (২৪ ঘণ্টা / ১ ঘণ্টা), বড় button (Outlook VML fallback), fallback link box, নিরাপত্তা নোট; external image নেই

## 2.10.0
- Forgot password (Resend email, ১ ঘণ্টা single-use hashed token, reset-এ সব session logout) + signup email verification; env না থাকলে feature বন্ধ, crash নয়
- Google Sign-In (env-gated, state+PKCE, id_token server-side verify); unverified email account-এ auto-link নয় — password login-এর পর Settings থেকে link
- Per-merchant webhook URL/secret + returnUrl host allowlist (Admin → Settings → Security); legacy global webhook শুধু সবচেয়ে পুরনো merchant-এর fallback
- API key auth: POST /api/orders (server-stored amount) + status API-তে Bearer key; HMAC-signed checkout link; legacy unsigned checkout merchant setting দিয়ে নিয়ন্ত্রণযোগ্য (আগের merchant-দের চালু, নতুনদের বন্ধ)
- Merchant approval: নতুন signup pending, super-admin (SUPER_ADMIN_EMAILS) approve/suspend; pending merchant-এর checkout live নয়
- Public options API-তে শুধু enabled option; TrxID unique per-merchant; verify-এ amount/method statement মেলানো বাধ্যতামূলক; payment-link orderId random
- Per-merchant checkout branding: নাম/logo/brand color prominent, "Powered by Hasan Pay" ছোট/লুকানো যায়; branding merchant ID থেকে, host-নির্ভর নয় (ভবিষ্যৎ subdomain-এ একই code)
- Password field-এ "দেখুন" লেখার বদলে চোখ আইকন

## 2.9.8
- Security hardening: login-এ email আছে কিনা বোঝা যাবে না (generic error + equal-time check), সব cookie-auth পরিবর্তনে cross-origin (CSRF) block, payment status API থেকে customer নাম/ফোন সরানো + rate limit, payment-link amount server-side enforce (URL বদলে কমানো যাবে না), visit endpoint rate limit/validation, expired session cleanup

## 2.9.7
- QR upload: সব image format + raw fallback (পড়া যায়নি fix)

## 2.9.6
- QR ছবি 1024px sharp (smoothing off) — scan resolution ঠিক থাকবে

## 2.9.5
- Bangla QR ছবি ছাড়া enable/save হবে না

## 2.9.4
- Bangla QR বাছলে QR ছবি অবশ্যই দেখাবে (fallback সহ)

## 2.9.3
- Bangla QR ছবি upload করলেই option auto-enable (checkout-এ দেখাবে)

## 2.9.2
- Bangla QR আর checkout-এর সবার উপরে banner নয় — শুধু Net Banking-এ বাছলে দেখাবে

## 2.9.1
- Bangla QR Net Banking tab-এ

## 2.9.0
- Card/More tab বাদ — ৩ tab: Mobile Banking, Net Banking (CellFin/NexusPay), Bank; নতুন ব্যাংক NRBC, Dhaka Bank, Islami Bank; Bangla QR Bank-এ

## 2.8.0
- CellFin category আর জোর করে Mobile Banking নয় — admin Net Banking-এ রাখলে সেখানেই থাকবে

## 2.7.9
- Bangla QR/icon upload fix: SVG + createImageBitmap + FileReader fallback (was "ছবিটা পড়া যায়নি")

## 2.7.8
- Professional invoice page per payment: PAID seal/sticker when verified, print/PDF button

## 2.7.7
- Visitor stat: আজকের/মোট/checkout visitor Dashboard-এ


## 2.7.5
- Checkout copy box compact: Amount + Reference ছোট করে পাশাপাশি, Copy button ছোট — ফোনে সব তথ্য একসাথে দেখা যায়

## 2.7.4
- Merchant logo upload fix: SVG logo (width/height ছাড়া) দিলে "Logo ছবিটা পড়া যায়নি" আসত — এখন SVG সরাসরি নেয়, PNG/JPG/WebP createImageBitmap/FileReader দিয়ে পড়ে, যেকোনো standard ছবি চলবে

## 2.7.3
- Merchant settings sync fix: Settings-এ merchant নাম/logo/support বদলালে checkout-এ এখন সঙ্গে সঙ্গে নতুন তথ্যই দেখাবে — আগে পুরনো payment link-এর `&merchant=` snapshot (signup-এর সময়ের নাম) Settings-কে override করে পুরনো নাম দেখাত
- নতুন payment link / Integration code-এ আর merchant নাম বসে না, শুধু Merchant ID (`mid`) যায়; checkout প্রতিবার Settings থেকে সর্বশেষ নাম/logo পড়ে, তাই পুরনো link দিয়েও নতুন তথ্য দেখায়
- Settings save হলে account-এর business নামও sync হয় (sidebar/Brands/API fallback-এও নতুন নাম); logo/support মুছলে checkout থেকেও মুছে যায়
- Integration JavaScript snippet-এ Merchant ID (`mid`) যোগ — আগে snippet-এ mid ছিল না

## 2.7.2
- Transaction Delete button (confirm সহ: "হ্যাঁ, মুছুন / বাতিল") — নিজের merchant-এর transaction-ই মুছা যাবে
- Status Received/Failed/Pending যেকোনো সময় বদলানো যায় (ভুল approve হলে আবার অন্য status চাপলেই হবে)

## 2.7.0
- Payment Links database-এ সেভ: list page-এ সব link থাকে, refresh/logout-এ হারায় না, Copy/Open/Delete
- Payment Option inline edit: row-তেই Edit খুলে নাম/category/নাম্বার/fee/instructions বদলে Save
- Login loop fix: login-এর আগের null check cache হয়ে Admin থেকে Welcome Back-এ ফেরত পাঠাত — এখন login হলেই সরাসরি Admin
- CellFin সবসময় Mobile Banking category-তে (পুরনো ভুল saved category-ও ঠিক হয়)

## 2.6.2
- Checkout: খালি category tab (Card/Net/More-এ enabled option না থাকলে) hide — customer খালি tab-এ গিয়ে confuse হবে না, নিচে অন্য category-র option-ও দেখাবে না; একটাই category থাকলে tab bar-ই নেই
- Number + Amount + Reference checkout-এর উপরে বড় prominent card-এ (প্রতিটার Copy button সহ), steps-এর নিচের duplicate copy button বাদ

## 2.6.1
- Reference short: নামের শেষ অংশ + পুরো registration, space ছাড়া (Hasan21223052045)
- Net Banking fix: NexusPay/bank account Net Banking tab-এই দেখাবে (পুরনো saved 'mobile' category read-এ ঠিক হয়), সব tab clickable
- Login smooth: cached user-এ Admin সঙ্গে সঙ্গে খোলে, "Login যাচাই" flash নেই, data background-এ লোড

## 2.6.0
- Checkout header: merchant logo+name (admin Settings upload), Hasan Pay only small Powered by footer
- Method-wise distinct steps; Reference = name + registration, copy buttons with feedback
- Session cookie always persistent (refresh keeps login); Net Banking quick-add in admin
## 2.5.0 — Merchant ID + per-account data (global bug fix)
- প্রতিটা account-এর নিজস্ব public Merchant ID (`HP-XXXXXXXXXX`) — Admin → Integration tab-এ বড় করে দেখায়, copy বাটনসহ; এই ID Fest site-এ বসবে (`NEXT_PUBLIC_HASAN_PAY_MERCHANT_ID` env)
- Payment options, settings, payments এখন per-account: এক merchant অন্যের option/settings/transaction দেখতে বা বদলাতে পারবে না (আগে সব global ছিল)
- Checkout link-এ `?mid=HP-...` বাধ্যতামূলক — mid ছাড়া checkout স্পষ্ট error দেখায়; শুধু ওই merchant-এর option/fee/settings আসে, payment ওই merchant-এর নামেই সেভ হয়
- Secret API key (`hp_live_...`): Integration tab থেকে generate/regenerate, একবারই দেখায়, database-এ শুধু SHA-256 hash থাকে
- নতুন signup-এ নিজস্ব default option (সব disabled) + settings auto-seed হয়
- Migration automatic: পুরনো global option/settings/payment সবচেয়ে পুরনো account-এর (মূল মালিকের) নামে চলে যায় — কিছু হারায় না
## 2.4.1 — Logo click fix
- Logo/Hasan Pay নামে click করলে আর logout/home নয়: login থাকলে Dashboard, না থাকলে Home; logout শুধু Log Out button-এ
## 2.4.0 — Compact mobile-first
- Phone-এ সব compact: ছোট font/padding/card, checkout method grid 3 column, admin stat 2 column, এক screen-এ বেশি তথ্য
## 2.3.0 — Method fee + QR upload
- প্রতিটা payment method-এ admin থেকে Fee % + Fixed fee (৳) set করা যাবে (row-তেই input + Save, Edit form-এও)
- Checkout-এ method select করলেই total auto update: Amount + Fee = মোট দিতে হবে breakdown, header/steps/Copy/Submit সব total অনুযায়ী
- Transaction-এ amount, fee, total আলাদা save; Dashboard/Admin-এ breakdown দেখায়; server নিজে fee হিসাব করে (client-এর total বিশ্বাস করে না)
- Bangla QR শুধু Bangla QR option-এ: card-এ বড় QR upload বাটন + preview (অন্য method-এ QR নয়)
- Checkout One Tap-এ Bangla QR বড় (240px) + scan steps
- TrxID submit-এর পর Pending/Review page: breakdown, ৫ সেকেন্ড countdown-এ returnUrl-এ auto redirect, 'এখনই ফিরুন' + cancelUrl বাটন
## 2.2.0 — Transaction status button + Integration page
- প্রতিটা transaction card-এ বড় ✅ Received / ❌ Failed / ⏳ Pending button, এক tap-এ update, Dashboard count সঙ্গে সঙ্গে বদলায়
- নতুন Integration page: amount/orderId/returnUrl বসালেই payment link, HTML বাটন ও JavaScript redirect code copy-paste (Marketing Fest example সহ)
- Settings-এ সহজ Bangla label
## 2.1.0 — আসল brand logo + bKash Merchant + mobile menu
- Ball/letter icon বাদ: প্রতিটা method-এ আসল brand logo (official site/Wikimedia থেকে bundle, public/icons)
- bKash আর bKash Merchant আলাদা option; Merchant-এ Payment steps (Send Money নয়)
- Mobile admin: উপরে hamburger toggle, menu drawer-এ লুকানো, content Dashboard থেকে শুরু
## 2.0.5 — Setup ছাড়া enable নয়
- Default সব option disabled; নাম্বার/account/QR setup না করলে toggle disabled + 'আগে setup করুন'
- Checkout-এ শুধু setup + enabled option; server-ও একই নিয়ম enforce করে
## 2.0.4 — নাম্বার বসানো সহজ
- Admin Payment Options-এর প্রতিটা row-তেই বড় 'নাম্বার / Account' input + Save — Edit খুঁজতে হবে না
## 2.0.3 — Brand icons + no layout shift
- প্রতিটা payment method-এ bundled brand icon (public/icons/*.svg) checkout+admin-এ; admin থেকে icon বদলালে সেটাই দেখাবে
- Save/processing/success/error এখন fixed toast overlay — options নিচে নামবে না, layout shift zero
## 2.0.2 — Payment option save fix
- Save আর "processing"-এ আটকে থাকবে না: 20s timeout + স্পষ্ট error/success
- Server: delete + অনেক insert-এর বদলে এক transaction (দ্রুত, atomic)
- QR/icon upload auto-shrink (512px) — mobile internet-এ save দ্রুত
- Save চলার সময় button disabled, form মুছবে না server confirm না হলে
## 2.0.1 — Signup/login fix
- Bug: signup form server-এ confirm password পাঠাত না, তাই account তৈরি
  হতো না আর login-এ 'password ভুল' দেখাত — এখন confirm পাঠায়
- Login: account না থাকলে স্পষ্ট বার্তা 'আগে Sign Up করুন'
## 2.0.0 — সব demo সরানো, শুধু আসল database
- Demo account, demo data/banner/placeholder, ভুয়া transaction/customer/
  invoice/report, test TrxID — সব সরানো হয়েছে
- Login/signup/options/settings/payments শুধু Neon Postgres
  (`DATABASE_URL`) — in-memory fallback নেই; `DATABASE_URL` না থাকলে
  পরিষ্কার setup error (503 `database_not_configured`)
- Admin dashboard/invoices/customers/reports এখন আসল জমা হওয়া পেমেন্ট
  থেকে হিসাব করে; খালি থাকলে empty state
- নম্বর/QR না বসানো payment option দিয়ে submit বন্ধ (client + server)
- Checkout-এ amount/orderId মূল ওয়েবসাইট থেকে আসতে হবে (default নেই)
## 1.5.0 — Steps, icons, Bangla QR, full admin settings
- Every method shows numbered 1-2-3-4 payment steps on checkout
  (bKash/Nagad/Rocket/bank/card/QR), admin-editable per option with
  {number} {amount} {reference} {method} placeholders; copy buttons for
  number/amount/reference; PIN/OTP only in the customer's own app
- Bangla QR option: One Tap banner + QR card, admin QR image URL/upload,
  QR scan steps
- Method icons: admin icon image URL/upload per option, brand-colour
  badge by default; shown on checkout cards and admin list
- Admin full edit: name/number/category/colour/initials/steps/QR/icon/
  enable/order (up/down) — all DB-backed, reflected on every checkout
- Site settings (merchant name, support phone/email, default return URL)
  in admin, DB-backed, shown on checkout
## 1.4.0 — Hosted checkout for Marketing Fest (PipraPay model)
- Checkout accepts amount/orderId/returnUrl/name/phone/email; submit saves
  the payment as PENDING in the database and redirects back to the main
  website with status=pending ("অপেক্ষা করুন — verify করে জানানো হবে")
- Registration confirmation stays on the main website; admin
  verify/reject marking here is optional
- Status API (GET /api/payments/status?orderId=) + optional signed webhook
- Payment options can carry a receiving number, shown with Copy button
  on checkout (main site never shows payment numbers)
- Admin Transactions now lists real submitted payments
- Integration guide: docs/MARKETING_FEST_INTEGRATION.md
## 1.3.0 — Database + real login/options
- Server-side auth: scrypt password hashing, httpOnly session cookie,
  signup/login/logout APIs, auth rate limiting; works on any device
- Payment options stored on the server (Neon Postgres via DATABASE_URL):
  admin enable/disable/add/edit/delete now applies to every checkout
- Graceful fallback: without DATABASE_URL the app still runs in
- Tables auto-create on first use; see README for Neon + Vercel setup
## 1.2.0 — Payment options + gateway-style checkout
- Checkout redesigned (SSLCommerz-style layout, Hasan Pay branding):
  merchant + payable amount header, One Tap/QR banner, tabs
  (Card / Mobile Banking / Net Banking / More), method card grid
  (bKash, Nagad, Rocket, Upay, CellFin, mCash, tap, OK Wallet, Pocket,
  Pathao Pay, Google Pay, cards, banks…), Pay button + terms line
- Admin → Payment Options: enable/disable any option (disabled hidden
  from checkout), add custom option (name/category/colour/initials with
  live preview), edit/delete custom, search + category filter, reset
  defaults; state persists
- Safety: no card number, PIN, OTP or account password is ever collected;
  TrxID submission only
## 1.1.0 — Login + Sign-up
- Merchant sign-up (`/signup`): name, business, email, BD mobile, password
  strength meter, show/hide, confirm, consent
- Login (`/login`): email/password validation, remember me, show/hide,
  honest forgot-password note
- Protected `/admin`: redirects to `/login?next=/admin` without a session;
  user name/business in sidebar + topbar, Log Out
- Auth storage: hashed password, never plain text
- Home nav/hero/footer Sign Up links, sitemap entry, auth unit tests
## 1.0.0 — Product-quality pass
- Shared validation library (`lib/payments.js`) + unit tests (`npm test`)
- API hardening: rate limit, body-size/content-type checks, error codes
- Security headers (CSP/HSTS/frame-deny/permissions)
- SEO: OG/Twitter meta, canonical, robots, sitemap, manifest, favicon
- Accessibility: skip link, labels, aria states, focus-visible, reduced motion
- 404 / error / loading / empty states; form validation on login, checkout, admin
- Full README + `.env.example`
## 0.3.0 — Professional redesign (home/admin/checkout/login)
