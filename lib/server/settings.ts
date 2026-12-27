import "server-only";
import {providerEnv} from "./vault";
import { startFlow } from "./auth";
import { checkPrice, testBilling } from "./billing";
import { appOrigin, ownerPassword, sessionSecret, xConfig } from "./config";
import { database, mongoConfigured } from "./db";

function fields(...names: string[]) {
  const env=providerEnv();
  return names.map(name => {
    const configured = !!(env[name]||process.env[name])?.trim();
    return { name, configured, masked: configured ? "••••••••" : "Not set" };
  });
}

function appConfigured() {
  return !!(appOrigin() && sessionSecret() && ownerPassword());
}

export function settings() {
  const staged = fields("STRIPE_LIVE_SECRET_KEY", "STRIPE_LIVE_PRICE_ID", "STRIPE_LIVE_WEBHOOK_SECRET");
  const extra = fields("EXTRA_API_KEY", "EXTRA_API_SECRET");
  return [
    {
      id: "app", name: "App & owner", configured: appConfigured(), testable: true,
      fields: fields("APP_URL", "SESSION_SECRET", "OWNER_PASSWORD", "CONTACT_EMAIL"),
      rotation: "Replace the password to sign out the owner, or the signing secret to sign out everyone. Restart after changes. Contact email is optional and public.",
    },
    {
      id: "x", name: "X sign-in", configured: !!xConfig(), testable: true,
      fields: fields("X_CLIENT_ID", "X_CLIENT_SECRET"),
      rotation: "Regenerate the OAuth 2.0 secret in X, update server secrets and restart. Verify the callback URL and sign in again.",
    },
    {
      id: "mongodb", name: "MongoDB", configured: mongoConfigured(), testable: true,
      fields: fields("MONGODB_URI", "MONGODB_DB"),
      rotation: "Create a replacement database user, update the URI and restart. Test saves before revoking the old user. Database name defaults to launchperks.",
    },
    {
      id: "stripe", name: "Stripe test mode", configured: !!testBilling(providerEnv()), testable: true,
      fields: fields("STRIPE_TEST_SECRET_KEY", "STRIPE_TEST_PRICE_ID", "STRIPE_TEST_WEBHOOK_SECRET"),
      rotation: "Roll the test key or webhook signing secret in Stripe, update server secrets and restart. Verify a signed test delivery before retiring old credentials.",
    },
    {
      id: "live", name: "Stripe live · disabled", configured: staged.every(f => f.configured),
      fields: staged, testable: false,
      rotation: "Staging only. Leave blank unless needed for inventory. Rotate in Stripe and your secret manager. Live billing cannot be enabled here.",
    },
    {
      id: "extra", name: "Extra API credentials", configured: extra.every(f => f.configured),
      fields: extra, testable: false,
      rotation: "Optional inventory only. Issue a replacement pair with the provider, update server secrets, restart and revoke the old pair. No external calls are made.",
    },
  ];
}

export async function testConnection(id: "app" | "mongodb" | "x" | "stripe") {
  try {
    switch (id) {
      case "app":
        if (appConfigured()) return { ok: true, message: "App origin, signing key and owner settings validated." };
        break;
      case "mongodb":
        await database().command({ ping: 1 });
        return { ok: true, message: "MongoDB responded to ping." };
      case "stripe": {
        const billing = testBilling(providerEnv());
        if (billing && await checkPrice(billing)) {
          return { ok: true, message: "Stripe confirmed the active one-time test price. Verify webhooks separately." };
        }
        break;
      }
      case "x": {
        const config = xConfig();
        if (!config) break;
        const { url } = startFlow(config, null);
        const result = await fetch(url, {
          redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(8000),
        });
        await result.body?.cancel();
        if (result.status >= 200 && result.status < 400) {
          return { ok: true, message: "X authorization is reachable. Sign in to verify credentials and callback." };
        }
      }
    }
  } catch {
    // Never surface provider exceptions, which may echo secrets.
  }
  return { ok: false, message: "Check server configuration and provider connectivity, then try again." };
}
