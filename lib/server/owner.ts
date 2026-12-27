import "server-only";
import { z } from "zod";
import { matches, ownerKey } from "./auth";
import { ownerPassword, sessionSecret } from "./config";
import { failure, json } from "./http";
import { readCookie, setCookie } from "./session";

export async function isOwner(): Promise<boolean> {
  const secret = sessionSecret();
  const password = ownerPassword();
  if (!secret || !password) return false;
  return (await readCookie("owner", ownerKey(secret, password))) === true;
}

// Best effort per process. The edge should also enforce a distributed login limit.
let failures = 0;
let resetAt = 0;

export async function login(body: unknown) {
  const secret = sessionSecret();
  const password = ownerPassword();
  if (!secret || !password) return failure(503, "Owner access is not configured.");
  const now = Date.now();
  if (now >= resetAt) {
    resetAt = now + 60_000;
    failures = 0;
  }
  if (failures >= 8) return failure(429, "Too many attempts. Try again in a minute.");
  const input = z.object({ password: z.string() }).strict().safeParse(body);
  if (!input.success || !matches(input.data.password, password)) {
    failures++;
    return failure(401, "Invalid credentials.");
  }
  failures = 0;
  await setCookie("owner", true, 3600, ownerKey(secret, password));
  return json({ ok: true });
}
