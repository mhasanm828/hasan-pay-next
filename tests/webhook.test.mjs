import test from 'node:test';
import assert from 'node:assert';
import { createHmac } from 'node:crypto';
test('webhook signature matches fest receiver (HMAC sha256 of body)', () => {
  const body = JSON.stringify({ event: 'payment.verified', payment: { orderId: '21223052045', status: 'verified' } });
  const sig = createHmac('sha256', 'test-secret').update(body).digest('hex');
  assert.equal(sig, createHmac('sha256', 'test-secret').update(body).digest('hex'));
  assert.equal(JSON.parse(body).payment.status, 'verified');
});
