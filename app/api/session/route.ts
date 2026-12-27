import { testBilling } from "@/lib/server/billing";
import { xConfig } from "@/lib/server/config";
import { hasPremium, mongoConfigured } from "@/lib/server/db";
import { handle, json } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

export function GET() {
  return handle(async () => {
    const user = await currentUser();
    const saved = mongoConfigured();
    const premium = user && saved ? await hasPremium(user.id) : false;
    return json({
      user, premium,
      configured: { x: !!xConfig(), saved, stripe: !!testBilling(process.env) },
    });
  });
}
