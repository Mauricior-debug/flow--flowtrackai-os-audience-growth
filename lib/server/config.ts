import "server-only";
import {providerEnv} from "./vault";

export function appOrigin() {
  try {
    const url = new URL(process.env.APP_URL ?? "");
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    return url.href === `${url.origin}/` ? url.origin : null;
  } catch {
    return null;
  }
}

export function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.trim().length >= 32 ? secret : null;
}

export function ownerPassword() {
  const password = process.env.OWNER_PASSWORD;
  return password && password.trim().length >= 16 && password !== sessionSecret()
    ? password
    : null;
}

export function xConfig() {
  const origin = appOrigin();
  const env=providerEnv();
  const clientId = env.X_CLIENT_ID?.trim();
  const clientSecret = env.X_CLIENT_SECRET?.trim();
  return origin && sessionSecret() && clientId && clientSecret
    ? { clientId, clientSecret, redirectUri: `${origin}/api/auth/x/callback` }
    : null;
}
