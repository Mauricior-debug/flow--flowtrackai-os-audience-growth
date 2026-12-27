import { startCheckout, testBilling } from "@/lib/server/billing";
import {providerEnv} from "@/lib/server/vault";
import { appOrigin } from "@/lib/server/config";
import { hasPremium } from "@/lib/server/db";
import { failure, json, mutation } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

export function POST(request: Request) {
  return mutation(request, async () => {
    const user = await currentUser();
    if (!user) return failure(401, "Sign in to start Checkout.");
    const billing = testBilling(providerEnv());
    const origin = appOrigin();
    if (!billing || !origin) return failure(503, "Stripe test billing is not configured.");
    if (await hasPremium(user.id)) return failure(409, "Premium already unlocked.");
    const url = await startCheckout(billing, user.id, origin);
    return url ? json({ url }) : failure(503, "Test Checkout is unavailable.");
  });
}
