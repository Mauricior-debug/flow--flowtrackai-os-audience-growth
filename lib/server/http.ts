import "server-only";
import { appOrigin } from "./config";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function failure(status: number, error: string) {
  return json({ error }, status);
}

export function redirect(url: URL) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: url.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

// Never serialize or log provider errors (they can contain credentials or request data).
export async function handle(action: () => Promise<Response>) {
  try {
    return await action();
  } catch {
    return failure(503, "Service unavailable. Please try again later.");
  }
}

export function mutation(request: Request, action: (body: unknown) => Promise<Response>) {
  return handle(async () => {
    const origin = appOrigin();
    if (!origin) return failure(503, "App URL not configured.");
    if (request.headers.get("origin") !== origin) return failure(403, "Invalid origin.");
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return failure(415, "Expected JSON.");
    }
    const text = await boundedBody(request, 4096);
    if (text === null) return failure(413, "Request too large.");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return failure(400, "Invalid JSON.");
    }
    return action(body);
  });
}

export async function boundedBody(request: Request, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks).toString("utf8");
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}
