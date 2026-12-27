import "server-only";
import { cookies } from "next/headers";
import { profile, sign, verify, type User } from "./auth";
import { appOrigin, sessionSecret } from "./config";

type Purpose = "owner" | "user" | "flow";

function cookieName(purpose: Purpose) {
  const secure = !appOrigin()?.startsWith("http://");
  return `${secure ? "__Host-" : ""}launchperks-${purpose}`;
}

export async function readCookie(purpose: Purpose, key = sessionSecret()) {
  if (!key || !appOrigin()) return null;
  const token = (await cookies()).get(cookieName(purpose))?.value;
  return verify(key, purpose, token);
}

export async function setCookie(
  purpose: Purpose,
  value: unknown,
  seconds: number,
  key = sessionSecret(),
) {
  if (!key && seconds) throw new Error("Sessions not configured.");
  const name = cookieName(purpose);
  (await cookies()).set(name, key && seconds ? sign(key, purpose, value, seconds) : "", {
    maxAge: seconds,
    httpOnly: true,
    secure: name.startsWith("__Host-"),
    sameSite: purpose === "owner" ? "strict" : "lax",
    path: "/",
  });
}

export async function currentUser(): Promise<User | null> {
  return profile.safeParse(await readCookie("user")).data ?? null;
}
