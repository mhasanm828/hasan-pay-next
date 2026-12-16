# Marketing Fest ↔ Hasan Pay integration (PipraPay model)

Hasan Pay শুধু **hosted checkout**: payment options, পেমেন্ট নম্বর ও
নির্দেশনা দেখায়, customer TrxID submit করে, পেমেন্ট **pending** হিসেবে
save হয়, তারপর customer মূল ওয়েবসাইটে (Marketing Fest) ফিরে যায়।
**Registration confirm করা মূল Fest site-এর কাজ** — Hasan Pay-তে verify
করা বাধ্যতামূলক নয় (admin চাইলে status চিহ্নিত করতে পারে, ঐচ্ছিক)।
Fest site-এ কোনো payment number দেখাতে হবে না — নম্বর Hasan Pay
checkout-এই দেখাবে (Admin → Payment Options → Edit → পেমেন্ট নম্বর)।

## 1) Fest থেকে checkout-এ পাঠানো (redirect)

Registration form submit-এর পর customer-কে এই URL-এ redirect করুন:

```
https://<hasan-pay-domain>/checkout?amount=999&orderId=REG-1234&mid=HP-XXXXXXXXXX&returnUrl=https%3A%2F%2Fmarketing-fest.bmcollege.site%2Fpayment-return&name=Customer%20Name&phone=01XXXXXXXXX&email=customer@example.com
```

| Param | বাধ্যতামূলক | মানে |
|---|---|---|
| `amount` | হ্যাঁ | পূর্ণ সংখ্যা, ৳1–৳500,000 |
| `orderId` | হ্যাঁ | Fest-এর registration/order ID (পরে status খুঁজতে লাগবে) |
| `mid` | হ্যাঁ | Merchant ID `HP-XXXXXXXXXX` (Hasan Pay Admin → Integration tab থেকে; Fest Vercel env `NEXT_PUBLIC_HASAN_PAY_MERCHANT_ID`) — এটা ছাড়া checkout error দেখাবে, কারণ কোন merchant-এর option দেখাবে তা বোঝা যাবে না |
| `returnUrl` | হ্যাঁ | Submit-এর পর যেখানে ফিরবে (https) |
| `name` / `phone` / `email` | না | Customer তথ্য — pending record-এ save থাকে |

Next.js উদাহরণ (Fest site-এ, পরে বসানো হবে):

```js
const url = new URL('https://<hasan-pay-domain>/checkout');
url.searchParams.set('amount', fee);
url.searchParams.set('orderId', registration.id);
url.searchParams.set('returnUrl', 'https://marketing-fest.bmcollege.site/payment-return');
url.searchParams.set('name', registration.name);
url.searchParams.set('phone', registration.phone);
redirect(url.toString());
```

## 2) Customer ফিরে আসা (return)

Submit সফল হলে Hasan Pay redirect করে:

```
https://marketing-fest.bmcollege.site/payment-return?status=pending&orderId=REG-1234&paymentId=<id>
```

Fest-এর `/payment-return` page-এ দেখাবেন:
**"পেমেন্ট জমা হয়েছে। অপেক্ষা করুন — verify করে জানানো হবে।"**
Registration তখনো confirm করবেন না।

## 3) Verify ও confirm (Fest site-এর কাজ)

Admin Hasan Pay panel-এ (Transactions) pending তালিকা দেখে TrxID মিলিয়ে
নিজের Fest admin থেকে registration confirm করবে। চাইলে Hasan Pay-তেও
"Mark verified" চাপা যায় (ঐচ্ছিক)।

Programmatic status check:

```http
GET https://<hasan-pay-domain>/api/payments/status?orderId=REG-1234
→ { "ok": true, "status": "pending", "payment": { "amount": 999,
    "method": "bKash", "trxid": "...", "customerPhone": "..." } }
```

Status হতে পারে: `pending` / `verified` / `rejected` / `not_found`।

## 4) Webhook (ঐচ্ছিক)

Hasan Pay-র Vercel env-এ বসালে প্রতিটি ঘটনায় Fest site-এ POST যাবে:

- `WEBHOOK_URL=https://marketing-fest.bmcollege.site/api/hasanpay-webhook`
- `WEBHOOK_SECRET=<লম্বা গোপন লেখা>` (দুই site-এ একই)

Event: `payment.pending`, `payment.verified`, `payment.rejected`।
Header `X-HasanPay-Signature` = body-র HMAC-SHA256 hex (secret দিয়ে)।
Fest side-এ signature মিলিয়ে তবেই বিশ্বাস করবেন:

```js
import {createHmac, timingSafeEqual} from 'node:crypto';
const sig = req.headers.get('x-hasanpay-signature');
const expected = createHmac('sha256', process.env.WEBHOOK_SECRET)
  .update(rawBody).digest('hex');
const ok = sig && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
```

## 5) নিরাপত্তা env

- `RETURN_URL_HOSTS=marketing-fest.bmcollege.site,marketing-fest.vercel.app`
  বসালে শুধু এই host-গুলোতেই return redirect যাবে (সুপারিশ করা হয়)।
- `DATABASE_URL` (Neon) বাধ্যতামূলক — না থাকলে checkout setup error দেখাবে, পেমেন্ট জমা নেবে না।

## মনে রাখবেন

- টাকা অটো verify হয় না; TrxID দেখে মানুষ verify করে মূল সাইটে
  confirm করে। অটো verify-এর জন্য merchant API / লাইসেন্সপ্রাপ্ত
  গেটওয়ে লাগবে।
- একই TrxID দুইবার submit করা যায় না (409)।
- Disabled payment option checkout-এ দেখায় না, submit-ও নেয় না।
