import { reconcilePayment, testBilling } from "@/lib/server/billing";
import { grantPremium, hasPremium } from "@/lib/server/db";
import { failure, json, mutation } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";
import { providerEnv } from "@/lib/server/vault";

export function POST(request: Request) {
  return mutation(request, async body => {
    const user = await currentUser();
    if (!user) return failure(401, "Sign in to check payment.");
    if (await hasPremium(user.id)) return json({ premium: true });
    if (!body || typeof body !== "object" || !("sessionId" in body) || typeof body.sessionId !== "string")
      return failure(400, "Missing checkout reference.");
    const billing = testBilling(providerEnv());
    if (!billing) return failure(503, "Checkout is unavailable.");
    const result = await reconcilePayment(billing, user.id, body.sessionId, grantPremium);
    return json({ premium: result === "granted" });
  });
}
