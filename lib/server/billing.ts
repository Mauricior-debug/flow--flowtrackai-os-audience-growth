import Stripe from "stripe";
import { z } from "zod";

const testConfig = z.object({
  STRIPE_TEST_SECRET_KEY: z.string().regex(/^(?:sk|rkcs)_test_[A-Za-z0-9]+$/),
  STRIPE_TEST_PRICE_ID: z.string().regex(/^price_[A-Za-z0-9]+$/),
  STRIPE_TEST_WEBHOOK_SECRET: z.string().regex(/^whsec_[A-Za-z0-9]+$/),
});

export function testBilling(env: Record<string, string | undefined>) {
  const input = testConfig.safeParse(env);
  if (!input.success) return null;
  const { STRIPE_TEST_SECRET_KEY, STRIPE_TEST_PRICE_ID, STRIPE_TEST_WEBHOOK_SECRET } = input.data;
  return {
    stripe: new Stripe(STRIPE_TEST_SECRET_KEY, { timeout: 8000, maxNetworkRetries: 1 }),
    priceId: STRIPE_TEST_PRICE_ID,
    webhookSecret: STRIPE_TEST_WEBHOOK_SECRET,
  };
}

type Billing = NonNullable<ReturnType<typeof testBilling>>;

export async function checkPrice({ stripe, priceId }: Billing) {
  const price = await stripe.prices.retrieve(priceId);
  return price.id === priceId && price.active && price.livemode === false &&
    price.type === "one_time" && (price.unit_amount ?? 0) > 0;
}

const product = "launchperks-premium-test";

export async function startCheckout(billing: Billing, userId: string, origin: string) {
  if (!(await checkPrice(billing))) return null;
  const { stripe, priceId } = billing;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: userId,
    metadata: { product, priceId },
    success_url: `${origin}/premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/premium?checkout=cancel`,
  }, {
    // Reuse the hosted session for rapid repeated clicks or a connection retry.
    idempotencyKey: `${product}-v2-${priceId}-${userId}-${Math.floor(Date.now() / 300000)}`,
  });
  if (session.livemode !== false || !session.id.startsWith("cs_test_") || !session.url) return null;
  const url = new URL(session.url);
  return url.origin === "https://checkout.stripe.com" ? url.href : null;
}

const paidSession = z.object({
  id: z.string().regex(/^cs_test_[A-Za-z0-9]+$/),
  object: z.literal("checkout.session"),
  livemode: z.literal(false),
  mode: z.literal("payment"),
  status: z.literal("complete"),
  payment_status: z.literal("paid"),
  amount_total: z.number().int().positive(),
  client_reference_id: z.string().regex(/^\d{1,24}$/),
  metadata: z.object({ product: z.literal(product), priceId: z.string() }),
});

const paidEvent = z.object({
  id: z.string().regex(/^evt_[A-Za-z0-9]+$/),
  livemode: z.literal(false),
  type: z.enum(["checkout.session.completed", "checkout.session.async_payment_succeeded"]),
  data: z.object({ object: paidSession }),
});

export async function receivePayment(
  { stripe, priceId, webhookSecret }: Billing,
  raw: string,
  signature: string,
  grant: (userId: string, sessionId: string, eventId: string) => Promise<void>,
) {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, webhookSecret);
  } catch {
    return "invalid";
  }
  const parsed = paidEvent.safeParse(event);
  if (!parsed.success) return "ignored";
  return fulfill(stripe, priceId, parsed.data.data.object, parsed.data.id, grant);
}

type Grant = (userId: string, sessionId: string, eventId: string) => Promise<void>;

export async function reconcilePayment(
  { stripe, priceId }: Billing, userId: string, sessionId: string, grant: Grant,
) {
  if (!/^cs_test_[A-Za-z0-9]{1,200}$/.test(sessionId)) return "ignored";
  const verified = paidSession.safeParse(await stripe.checkout.sessions.retrieve(sessionId));
  if (!verified.success || verified.data.id !== sessionId || verified.data.client_reference_id !== userId)
    return "ignored";
  return fulfill(stripe, priceId, verified.data, "stripe-retrieval", grant);
}

async function fulfill(stripe: Stripe, priceId: string, session: z.infer<typeof paidSession>, source: string, grant: Grant) {
  if (session.metadata.priceId !== priceId) return "ignored";

  // Verify the purchase against the configured account, not just webhook metadata.
  const lines = await stripe.checkout.sessions.listLineItems(session.id, { limit: 2 });
  const [item] = lines.data;
  if (lines.has_more || lines.data.length !== 1 || item.quantity !== 1 ||
      item.price?.id !== priceId || item.price.livemode !== false || item.price.type !== "one_time") {
    return "ignored";
  }
  await grant(session.client_reference_id, session.id, source);
  return "granted";
}
