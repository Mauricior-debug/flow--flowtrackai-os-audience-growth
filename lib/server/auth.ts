import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const profile = z.object({
  id: z.string().regex(/^\d{1,24}$/),
  name: z.string().min(1).max(128),
  username: z.string().regex(/^\w{1,30}$/),
});
export type User = z.infer<typeof profile>;

export function matches(value: string, expected: string) {
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(value), digest(expected));
}

function signature(secret: string, purpose: string, data: string) {
  return createHmac("sha256", secret).update(`${purpose}:${data}`).digest("base64url");
}

export function sign(secret: string, purpose: string, value: unknown, seconds: number) {
  const encoded = Buffer.from(
    JSON.stringify({ value, expires: Date.now() + seconds * 1000 }),
  ).toString("base64url");
  return `${encoded}.${signature(secret, purpose, encoded)}`;
}

export function verify(secret: string, purpose: string, token?: string): unknown {
  if (!token || token.length > 4096) return null;
  const [data, mac, ...extra] = token.split(".");
  if (!data || !mac || extra.length || !matches(mac, signature(secret, purpose, data))) {
    return null;
  }
  try {
    const { value, expires } = JSON.parse(Buffer.from(data, "base64url").toString());
    return Number.isSafeInteger(expires) && expires > Date.now() ? value : null;
  } catch {
    return null;
  }
}

export function ownerKey(secret: string, password: string) {
  return signature(secret, "owner", password);
}

export function nonce() {
  return randomBytes(32).toString("base64url");
}

export function localPath(input: string | null) {
  if (!input?.startsWith("/") || input.length > 512 || /[\\\x00-\x1f]/.test(input)) {
    return "/";
  }
  try {
    const url = new URL(input, "https://example.invalid");
    if (url.origin !== "https://example.invalid" || url.pathname.startsWith("//")) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export const flowSchema = z.object({
  state: z.string().length(43),
  verifier: z.string().length(43),
  next: z.string(),
});

type XConfig = { clientId: string; clientSecret: string; redirectUri: string };

export function startFlow(config: XConfig, next: string | null) {
  const flow = { state: nonce(), verifier: nonce(), next: localPath(next) };
  const url = new URL("https://x.com/i/oauth2/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: "tweet.read users.read",
    state: flow.state,
    code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return { flow, url };
}

const options = () => ({
  cache: "no-store" as const,
  redirect: "error" as const,
  signal: AbortSignal.timeout(8000),
});

export async function finishFlow(
  config: XConfig,
  flow: z.infer<typeof flowSchema>,
  query: URLSearchParams,
  send = fetch,
) {
  const code = query.get("code");
  if (!code || query.has("error") || !matches(query.get("state") ?? "", flow.state)) {
    return null;
  }
  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  const token = await send("https://api.x.com/2/oauth2/token", {
    ...options(),
    method: "POST",
    headers: { Authorization: `Basic ${basic}` },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      code_verifier: flow.verifier,
    }),
  });
  if (!token.ok) return null;
  const { access_token } = z.object({ access_token: z.string().min(1) }).parse(await token.json());
  const me = await send("https://api.x.com/2/users/me", {
    ...options(),
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!me.ok) return null;
  return profile.parse((await me.json()).data);
}
