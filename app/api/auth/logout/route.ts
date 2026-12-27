import { json, mutation } from "@/lib/server/http";
import { setCookie } from "@/lib/server/session";

export function POST(request: Request) {
  return mutation(request, async () => {
    await setCookie("user", null, 0);
    await setCookie("flow", null, 0);
    return json({ ok: true });
  });
}
