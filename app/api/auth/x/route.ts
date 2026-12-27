import { startFlow } from "@/lib/server/auth";
import { xConfig } from "@/lib/server/config";
import { failure, handle, redirect } from "@/lib/server/http";
import { setCookie } from "@/lib/server/session";

export function GET(request: Request) {
  return handle(async () => {
    const config = xConfig();
    if (!config) return failure(503, "X sign-in is not configured.");
    const { flow, url } = startFlow(config, new URL(request.url).searchParams.get("next"));
    await setCookie("flow", flow, 600);
    return redirect(url);
  });
}
