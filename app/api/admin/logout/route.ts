import { json, mutation } from "@/lib/server/http";
import { setCookie } from "@/lib/server/session";

export function POST(request: Request) {
  return mutation(request, async () => {
    await setCookie("owner", null, 0);
    return json({ ok: true });
  });
}
