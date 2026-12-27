import { receivePayment, testBilling } from "@/lib/server/billing";
import {providerEnv} from "@/lib/server/vault";
import { grantPremium } from "@/lib/server/db";
import { boundedBody, failure, handle, json } from "@/lib/server/http";

export function POST(request: Request) {
  return handle(async () => {
    const billing = testBilling(providerEnv());
    if (!billing) return failure(503, "Stripe test billing is not configured.");
    const signature = request.headers.get("stripe-signature");
    if (!signature) return failure(400, "Missing signature.");
    const raw = await boundedBody(request, 1024 * 1024);
    if (!raw) return failure(400, "Invalid payload.");
    const result = await receivePayment(billing, raw, signature, grantPremium);
    if (result === "invalid") return failure(400, "Invalid signature or payload.");
    return json({ received: true });
  });
}
