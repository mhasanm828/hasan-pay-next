# Changelog
## 1.5.0 — Steps, icons, Bangla QR, full admin settings
- Every method shows numbered 1-2-3-4 payment steps on checkout
  (bKash/Nagad/Rocket/bank/card/QR), admin-editable per option with
  {number} {amount} {reference} {method} placeholders; copy buttons for
  number/amount/reference; PIN/OTP only in the customer's own app
- Bangla QR option: One Tap banner + QR card, admin QR image URL/upload,
  demo placeholder labelled until the real QR is set; QR scan steps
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
  signup/login/logout/demo APIs, auth rate limiting; works on any device
- Payment options stored on the server (Neon Postgres via DATABASE_URL):
  admin enable/disable/add/edit/delete now applies to every checkout
- Graceful fallback: without DATABASE_URL the app still runs in
  demo-memory mode (data resets on server restart; UI shows the mode)
- Demo account is read-only for payment options
- Tables auto-create on first use; see README for Neon + Vercel setup
## 1.2.0 — Payment options + gateway-style checkout
- Checkout redesigned (SSLCommerz-style layout, Hasan Pay branding):
  merchant + payable amount header, One Tap/QR demo banner, tabs
  (Card / Mobile Banking / Net Banking / More), method card grid
  (bKash, Nagad, Rocket, Upay, CellFin, mCash, tap, OK Wallet, Pocket,
  Pathao Pay, Google Pay, cards, banks…), Pay button + terms line
- Admin → Payment Options: enable/disable any option (disabled hidden
  from checkout), add custom option (name/category/colour/initials with
  live preview), edit/delete custom, search + category filter, reset
  defaults; state persists in localStorage (demo)
- Safety: no card number, PIN, OTP or account password is ever collected;
  TrxID verification only, TEST MODE labelled throughout
## 1.1.0 — Login + Sign-up
- Merchant sign-up (`/signup`): name, business, email, BD mobile, password
  strength meter, show/hide, confirm, test-mode consent
- Login (`/login`): email/password validation, remember me, show/hide,
  honest forgot-password placeholder, one-click demo account
- Protected `/admin`: redirects to `/login?next=/admin` without a session;
  user name/business in sidebar + topbar, Log Out
- Demo auth storage: salted SHA-256 hash in localStorage, never plain text;
  clearly labelled test mode (production needs server-side auth)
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
