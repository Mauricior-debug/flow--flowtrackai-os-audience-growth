import { finishFlow, flowSchema } from "@/lib/server/auth";
import { xConfig } from "@/lib/server/config";
import { failure, handle, redirect } from "@/lib/server/http";
import { readCookie, setCookie } from "@/lib/server/session";

export function GET(request: Request) {
  return handle(async () => {
    const config = xConfig();
    if (!config) return failure(503, "X sign-in is not configured.");
    const flow = flowSchema.safeParse(await readCookie("flow")).data;
    await setCookie("flow", null, 0);
    const destination = new URL(flow?.next ?? "/", config.redirectUri);
    const user = flow
      ? await finishFlow(config, flow, new URL(request.url).searchParams).catch(() => null)
      : null;
    if (user) {
      await setCookie("user", user, 7 * 86400);
    } else {
      destination.searchParams.set("auth", "error");
    }
    return redirect(destination);
  });
}
