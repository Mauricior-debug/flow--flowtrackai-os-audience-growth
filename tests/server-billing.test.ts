import assert from "node:assert/strict";
import test from "node:test";
import { receivePayment, reconcilePayment, startCheckout, testBilling } from "../lib/server/billing";

// SDK signature verification is real; every outbound method is stubbed.
const env = {
  STRIPE_TEST_SECRET_KEY: "sk_test_fixture",
  STRIPE_TEST_PRICE_ID: "price_fixture",
  STRIPE_TEST_WEBHOOK_SECRET: "whsec_fixture",
};
const price = { id: env.STRIPE_TEST_PRICE_ID, type: "one_time", livemode: false, active: true, unit_amount: 1 };
const session = {
  id: "cs_test_fixture", object: "checkout.session", status: "complete",
  mode: "payment", payment_status: "paid", livemode: false,
  amount_total: price.unit_amount, client_reference_id: "123",
  metadata: { product: "launchperks-premium-test", priceId: price.id },
};
const event = {
  id: "evt_fixture", object: "event", type: "checkout.session.completed",
  livemode: false, data: { object: session },
};

test("only an explicit complete set of test credentials enables Stripe", () => {
  assert.ok(testBilling(env));
  assert.ok(testBilling({ ...env, STRIPE_TEST_SECRET_KEY: "rkcs_test_fixture" }));
  for (const key of ["", "sk_live_fixture", "rk_live_fixture", "rkcs_live_fixture", "sk_test_", "prefix_sk_test_fixture"]) {
    assert.equal(testBilling({ ...env, STRIPE_TEST_SECRET_KEY: key }), null);
  }
  assert.equal(testBilling({ ...env, STRIPE_TEST_PRICE_ID: "" }), null);
  assert.equal(testBilling({ ...env, STRIPE_TEST_WEBHOOK_SECRET: undefined }), null);
  assert.equal(testBilling({ STRIPE_LIVE_SECRET_KEY: "sk_live_fixture" }), null);
});

test("Checkout validates the owner's price and never supplies an inline price", async t => {
  const billing = testBilling(env)!;
  const candidate = { ...price };
  t.mock.method(billing.stripe.prices, "retrieve", async () => candidate);
  const hosted = "https://checkout.stripe.com/c/pay/cs_test_fixture";
  const create = t.mock.method(billing.stripe.checkout.sessions, "create", async () => ({
    id: session.id, livemode: false, url: hosted,
  }));
  const start = () => startCheckout(billing, "123", "https://example.org");
  for (const override of [{ type: "recurring" }, { active: false }, { livemode: true }, { unit_amount: 0 }]) {
    Object.assign(candidate, price, override);
    assert.equal(await start(), null);
  }
  assert.equal(create.mock.callCount(), 0);
  Object.assign(candidate, price);
  assert.equal(await start(), hosted);
  assert.deepEqual(create.mock.calls[0].arguments[0], {
    mode: "payment", line_items: [{ price: price.id, quantity: 1 }],
    client_reference_id: "123", metadata: session.metadata,
    success_url: "https://example.org/premium?checkout=success&session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "https://example.org/premium?checkout=cancel",
  });
});

test("return verification requires the paid session, signed-in owner and configured price", async t => {
  const billing = testBilling(env)!;
  const candidate = { ...session };
  t.mock.method(billing.stripe.checkout.sessions, "retrieve", async () => candidate);
  const item = { price: { ...price }, quantity: 1 };
  t.mock.method(billing.stripe.checkout.sessions, "listLineItems", async () => ({ data: [item], has_more: false }));
  const grant = t.mock.fn(async () => {});
  const check = (user="123", id=session.id) => reconcilePayment(billing,user,id,grant);
  assert.equal(await check("456"), "ignored");
  assert.equal(await check("123","cs_live_fixture"), "ignored");
  assert.equal(await check("123","cs_test_wrong"), "ignored");
  candidate.payment_status = "unpaid";
  assert.equal(await check(), "ignored");
  candidate.payment_status = "paid";
  item.price.id = "price_other";
  assert.equal(await check(), "ignored");
  assert.equal(grant.mock.callCount(), 0);
  item.price.id = price.id;
  assert.equal(await check(), "granted");
  assert.equal(grant.mock.callCount(), 1);
});

test("webhooks require a recent signature, paid test session, account and matching one-time line", async t => {
  const billing = testBilling(env)!;
  const item = { price: { ...price }, quantity: 1 };
  const lines = t.mock.method(billing.stripe.checkout.sessions, "listLineItems",
    async () => ({ data: [item], has_more: false }));
  const grant = t.mock.fn(async () => {});
  const receive = (body: unknown, timestamp?: number, suffix = "") => {
    const payload = JSON.stringify(body);
    const signature = billing.stripe.webhooks.generateTestHeaderString({
      payload, timestamp, secret: billing.webhookSecret,
    });
    return receivePayment(billing, payload + suffix, signature, grant);
  };
  assert.equal(await receive(event, undefined, " "), "invalid");
  assert.equal(await receive(event, Math.floor(Date.now() / 1000) - 600), "invalid");
  assert.equal(await receive({ ...event, livemode: true }), "ignored");
  for (const override of [
    { livemode: true }, { payment_status: "unpaid" }, { amount_total: 0 }, { mode: "setup" },
    { client_reference_id: null }, { metadata: { ...session.metadata, priceId: "price_other" } },
  ]) {
    assert.equal(await receive({ ...event, data: { object: { ...session, ...override } } }), "ignored");
  }
  assert.equal(lines.mock.callCount(), 0);
  item.price.id = "price_other";
  assert.equal(await receive(event), "ignored");
  assert.equal(grant.mock.callCount(), 0);
  item.price.id = price.id;
  assert.equal(await receive(event), "granted");
  assert.deepEqual(grant.mock.calls[0].arguments, ["123", session.id, event.id]);
  assert.equal(await receive({ ...event, type: "checkout.session.async_payment_succeeded" }), "granted");
});
