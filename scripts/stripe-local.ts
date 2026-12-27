import { spawn, execFileSync } from "node:child_process";
import Stripe from "stripe";
import { providerEnv, storeProviders, vaultReady } from "../lib/server/vault";

async function main() {
  const origin = process.env.APP_URL || "";
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) || !vaultReady()) {
    throw Error("Use a loopback APP_URL and configure the local encrypted vault first.");
  }
  const env = providerEnv();
  const key = env.STRIPE_TEST_SECRET_KEY;
  if (!key || !/^(?:sk|rkcs)_test_[a-zA-Z0-9]+$/.test(key)) throw Error("Save a Stripe test secret in /admin first.");
  const stripe = new Stripe(key, { timeout: 10000 });
  const cli = process.env.STRIPE_CLI_PATH || "stripe";
  const childEnv: NodeJS.ProcessEnv = { NODE_ENV: "development" };
  for (const [name, value] of Object.entries(process.env)) {
    if (/^(path|home|userprofile|systemroot|temp|tmp|appdata|localappdata)$/i.test(name)) childEnv[name] = value;
  }
  childEnv.STRIPE_API_KEY = key;
  childEnv.STRIPE_CLI_TELEMETRY_OPTOUT = "1";
  const args = ["listen", "--events", "checkout.session.completed,checkout.session.async_payment_succeeded",
    "--forward-to", origin + "/api/webhooks/stripe"];
  const signing = execFileSync(cli, [...args, "--print-secret"], {
    env: childEnv, windowsHide: true, timeout: 20000, stdio: ["ignore","pipe","pipe"]
  }).toString().trim();
  if (!/^whsec_[a-zA-Z0-9]+$/.test(signing)) throw Error("No Stripe CLI signing secret.");
  if (env.STRIPE_TEST_WEBHOOK_SECRET && env.STRIPE_TEST_WEBHOOK_SECRET !== signing)
    throw Error("A different webhook is configured. Use an isolated local vault.");
  const price = env.STRIPE_TEST_PRICE_ID
    ? await stripe.prices.retrieve(env.STRIPE_TEST_PRICE_ID)
    : await stripe.prices.create({
        currency: "gbp", unit_amount: 500, product_data: { name: "LaunchPerks Premium (sandbox)" },
        metadata: { app: "launchperks-local" }
      }, { idempotencyKey: "launchperks-local-gbp-500-v1" });
  if (price.livemode || !price.active || price.type !== "one_time" || !price.unit_amount)
    throw Error("A valid one-time test price is required.");
  const child = spawn(cli, args, { env: childEnv, windowsHide: true, stdio: ["ignore","pipe","pipe"] });
  let ready = false;
  const timer = setTimeout(() => { if (!ready) child.kill(); }, 30000);
  for (const stream of [child.stdout, child.stderr]) {
    let buffer = "";
    stream.on("data", chunk => {
      buffer = (buffer + chunk.toString()).slice(-8192);
      if (!ready && buffer.includes(signing)) {
        try {
          if (!storeProviders({ STRIPE_TEST_WEBHOOK_SECRET: signing, STRIPE_TEST_PRICE_ID: price.id }, []))
            throw Error();
          ready = true;
          clearTimeout(timer);
          console.log("Listening for LaunchPerks sandbox checkouts. Keep this process running.");
        } catch { child.kill(); }
      }
      const status = chunk.toString().match(/\[(\d{3})\]/);
      if (status) console.log("Webhook HTTP", status[1]);
    });
  }
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => child.kill());
  child.on("error", () => { console.error("Could not run Stripe CLI."); process.exitCode = 1; });
  child.on("exit", code => {
    clearTimeout(timer);
    if (!ready || code) { console.error("Stripe listener stopped. Check CLI access and vault permissions."); process.exitCode = 1; }
  });
}

main().catch(() => {
  console.error("Cannot start the sandbox. Check Stripe CLI, test credentials and local vault settings.");
  process.exitCode = 1;
});
