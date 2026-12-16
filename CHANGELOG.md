# Changelog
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
