import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { finishFlow, localPath, nonce, ownerKey, sign, startFlow, verify } from "../lib/server/auth";

const config = {
  clientId: "client",
  clientSecret: nonce(),
  redirectUri: "https://example.org/api/auth/x/callback",
};

test("session signatures isolate owner, user and OAuth purposes; expire and rotate", () => {
  const secret = nonce();
  const owner = ownerKey(secret, nonce());
  const token = sign(owner, "owner", true, 60);
  assert.equal(verify(owner, "owner", token), true);
  assert.equal(verify(owner, "owner", token + "x"), null);
  assert.equal(verify(owner, "user", token), null);
  assert.equal(verify(secret, "owner", token), null);
  assert.equal(verify(ownerKey(secret, nonce()), "owner", token), null);
  assert.equal(verify(secret, "flow", sign(secret, "flow", {}, -1)), null);
});

test("redirects reject external destinations, including paths normalized to //", () => {
  for (const target of ["https://evil.test", "//evil.test", "/\\evil.test", "/..//evil.test"]) {
    assert.equal(localPath(target), "/");
  }
  assert.equal(localPath("/saved?q=tools#list"), "/saved?q=tools#list");
});

test("X authorization uses fresh S256 PKCE and read-only scopes; no write or token storage", async () => {
  const { flow, url } = startFlow(config, "/saved");
  assert.notEqual(startFlow(config, null).flow.state, flow.state);
  assert.equal(url.searchParams.get("scope"), "tweet.read users.read");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("code_challenge"),
    createHash("sha256").update(flow.verifier).digest("base64url"));
  assert.ok(!url.href.includes(config.clientSecret) && !url.href.includes(flow.verifier));
  const user = { id: "123", name: "Alex", username: "alex" };
  const requests: string[] = [];
  const send: typeof fetch = async (input, init) => {
    requests.push(String(input));
    if (requests.length === 1) {
      assert.equal((init?.body as URLSearchParams).get("code_verifier"), flow.verifier);
      return Response.json({ access_token: "fixture" });
    }
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer fixture");
    return Response.json({ data: { ...user, email: "discard@example.org" } });
  };
  const query = new URLSearchParams({ state: "wrong", code: "sample" });
  assert.equal(await finishFlow(config, flow, query, send), null);
  assert.equal(requests.length, 0);
  query.set("state", flow.state);
  assert.deepEqual(await finishFlow(config, flow, query, send), user);
  assert.deepEqual(requests, ["https://api.x.com/2/oauth2/token", "https://api.x.com/2/users/me"]);
});
