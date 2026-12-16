# Hasan Pay — যেকোনো website থেকে integration

যেকোনো website-এর form (registration, order, booking…) পূরণ শেষে
customer-কে সরাসরি Hasan Pay hosted checkout-এ redirect করুন।
Customer option বেছে (bKash/Nagad/Rocket/Bangla QR/bank…), ধাপে ধাপে
নির্দেশনা দেখে নিজের app-এ পেমেন্ট করে TrxID submit করবে। পেমেন্ট
**pending** save হয়ে customer আপনার site-এ ফিরে আসবে
(`?status=pending&orderId=...`) — সেখানে দেখাবেন:
**"পেমেন্ট জমা হয়েছে। অপেক্ষা করুন — verify করে জানানো হবে।"**
Verify ও confirm আপনার site-এর কাজ।

## Checkout URL

```
https://<hasan-pay-domain>/checkout
  ?amount=999
  &orderId=REG-1234
  &mid=HP-XXXXXXXXXX
  &returnUrl=https://your-site.com/payment-return
  &cancelUrl=https://your-site.com/payment-cancelled
  &name=Customer%20Name&phone=01XXXXXXXXX&email=customer@example.com
```

| Param | বাধ্যতামূলক | মানে |
|---|---|---|
| `amount` | হ্যাঁ | পূর্ণ সংখ্যা ৳1–৳500,000 |
| `orderId` | হ্যাঁ | আপনার site-এর order/registration ID |
| `mid` | হ্যাঁ | Merchant ID `HP-XXXXXXXXXX` (Admin → Integration) — checkout এই ID দিয়ে Settings-এর সর্বশেষ merchant নাম/logo/support পড়ে; নাম link-এ বসাতে হয় না, Settings বদলালে পুরনো link-এও নতুন নাম দেখায় (পুরনো link-এর `merchant=` param থাকলেও Settings-ই জিতবে) |
| `returnUrl` | হ্যাঁ* | Submit-এর পর ফেরার ঠিকানা (https) |
| `cancelUrl` | না | Cancel চাপলে ফেরার ঠিকানা (না দিলে returnUrl) |
| `name`/`phone`/`email` | না | Customer তথ্য, pending record-এ save থাকে |

*returnUrl না দিলে Hasan Pay admin-এর default return URL ব্যবহার হয়।

## Snippet — JavaScript (যেকোনো site)

```js
function payWithHasanPay({amount, orderId, name, phone, email}) {
  const url = new URL('https://<hasan-pay-domain>/checkout');
  url.searchParams.set('amount', amount);
  url.searchParams.set('orderId', orderId);
  url.searchParams.set('mid', 'HP-XXXXXXXXXX'); // আপনার Merchant ID
  url.searchParams.set('returnUrl', location.origin + '/payment-return');
  url.searchParams.set('cancelUrl', location.origin + '/payment-cancelled');
  if (name) url.searchParams.set('name', name);
  if (phone) url.searchParams.set('phone', phone);
  if (email) url.searchParams.set('email', email);
  location.href = url.toString();
}
// form submit-এর পর: payWithHasanPay({amount: 999, orderId: 'REG-1234', name, phone});
```

## Snippet — HTML form (GET)

```html
<form action="https://<hasan-pay-domain>/checkout" method="get">
  <input type="hidden" name="amount" value="999">
  <input type="hidden" name="orderId" value="REG-1234">
  <input type="hidden" name="mid" value="HP-XXXXXXXXXX">
  <input type="hidden" name="returnUrl" value="https://your-site.com/payment-return">
  <input type="hidden" name="cancelUrl" value="https://your-site.com/payment-cancelled">
  <button type="submit">Pay with Hasan Pay</button>
</form>
```

## Snippet — PHP

```php
<?php
$params = http_build_query([
  'amount' => 999, 'orderId' => 'REG-1234',
  'mid' => 'HP-XXXXXXXXXX',
  'returnUrl' => 'https://your-site.com/payment-return',
  'cancelUrl' => 'https://your-site.com/payment-cancelled',
  'name' => $name, 'phone' => $phone,
]);
header('Location: https://<hasan-pay-domain>/checkout?' . $params);
exit;
```

## Return page-এ যা করবেন

`GET /payment-return?status=pending&orderId=REG-1234&paymentId=...`
এলে "অপেক্ষা করুন — verify করে জানানো হবে" দেখান। পরে admin verify
করলে নিজের site থেকে registration/order confirm করুন। Status জানতে:

```http
GET https://<hasan-pay-domain>/api/payments/status?orderId=REG-1234
→ {"ok":true,"status":"pending","payment":{...}}
```

ঐচ্ছিক signed webhook: `docs/MARKETING_FEST_INTEGRATION.md` দেখুন।

## Marketing Fest উদাহরণ

```js
payWithHasanPay({
  amount: 999,                       // registration fee
  orderId: registration.id,          // Fest registration ID
  name: registration.name,
  phone: registration.phone,
});
// returnUrl: https://marketing-fest.bmcollege.site/payment-return
// cancelUrl: https://marketing-fest.bmcollege.site/register
```

Fest site-এ payment number দেখাতে হবে না — নম্বর, ধাপ, QR সব Hasan Pay
checkout-এই দেখায় (admin থেকে বদলানো যায়)।

## নিরাপত্তা

- Hasan Pay-তে PIN/OTP/card নম্বর কখনো চাওয়া হয় না।
- একই TrxID দুইবার জমা হয় না; disabled option-এ submit হয় না।
- Hasan Pay env-এ `RETURN_URL_HOSTS` বসালে শুধু অনুমোদিত host-এই
  return redirect যাবে।
- টাকা মানুষ TrxID দেখে verify করে; অটো verify-এর জন্য merchant API /
  লাইসেন্সপ্রাপ্ত গেটওয়ে লাগবে।
- `DATABASE_URL` (Neon) বাধ্যতামূলক — না থাকলে setup error দেখাবে।
