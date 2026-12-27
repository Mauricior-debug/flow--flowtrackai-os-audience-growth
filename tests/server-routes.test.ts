import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import test, { mock } from "node:test";
import { MongoClient } from "mongodb";
import { offers } from "../lib/offers";
import { nonce, sign } from "../lib/server/auth";

// Select the real server entry of Next's import marker in this test worker only.
registerHooks({
  resolve(name, context, next) {
    return name === "server-only"
      ? next(name, { ...context, conditions: [...context.conditions, "react-server"] })
      : next(name, context);
  },
});
const headers = createRequire(import.meta.url)("next/headers");
const origin = "https://example.org";
const password = nonce();
const secret = nonce();
const marker = nonce();
const env = {
  APP_URL: origin, SESSION_SECRET: secret, OWNER_PASSWORD: password,
  MONGODB_URI: "mongodb://127.0.0.1:1", MONGODB_DB: "fixture",
  X_CLIENT_ID: marker, X_CLIENT_SECRET: marker, CONTACT_EMAIL: "business@example.org",
  STRIPE_TEST_SECRET_KEY: "", STRIPE_TEST_PRICE_ID: "", STRIPE_TEST_WEBHOOK_SECRET: "",
  STRIPE_LIVE_SECRET_KEY: marker, STRIPE_LIVE_PRICE_ID: marker, STRIPE_LIVE_WEBHOOK_SECRET: marker,
  EXTRA_API_KEY: nonce(), EXTRA_API_SECRET: nonce(),
};
const jar = new Map<string, string>();
test("owner-only vault rejects live keys, masks stored values and supports removal",async()=>{
  const {mkdtempSync,readFileSync,unlinkSync,rmdirSync}=await import("node:fs");
  const {tmpdir}=await import("node:os");
  const {join}=await import("node:path");
  const path=mkdtempSync(join(tmpdir(),"launchperks-fixture-"));
  const file=join(path,"providers.enc");
  const key=(await import("node:crypto")).randomBytes(32).toString("hex");
  const previous=[process.env.LAUNCHPERKS_VAULT_KEY,process.env.LAUNCHPERKS_VAULT_DIR];
  process.env.LAUNCHPERKS_VAULT_KEY=key;
  process.env.LAUNCHPERKS_VAULT_DIR=path;
  const api=await import("../app/api/admin/settings/route");
  const login=await import("../app/api/admin/login/route");
  const {providerEnv}=await import("../lib/server/vault");
  const update={values:{EXTRA_API_KEY:marker},remove:[]};
  try{
    assert.equal((await api.POST(request(update))).status,401);
    await login.POST(request({password}));
    assert.equal((await api.POST(request(update,"https://other.example"))).status,403);
    for(const values of [{STRIPE_TEST_SECRET_KEY:"sk_live_fixture"},{OWNER_PASSWORD:"replacement"}]){
      assert.equal((await api.POST(request({values,remove:[]}))).status,400);
    }
    const res=await api.POST(request(update));
    assert.equal(res.status,200);
    assert.ok(!(await res.text()).includes(marker));
    assert.equal(providerEnv().EXTRA_API_KEY,marker);
    assert.ok(!readFileSync(file).includes(marker));
    await api.POST(request({values:{},remove:["EXTRA_API_KEY"]}));
    assert.equal(providerEnv().EXTRA_API_KEY,env.EXTRA_API_KEY);
  } finally {
    if(previous[0])process.env.LAUNCHPERKS_VAULT_KEY=previous[0];else delete process.env.LAUNCHPERKS_VAULT_KEY;
    if(previous[1])process.env.LAUNCHPERKS_VAULT_DIR=previous[1];else delete process.env.LAUNCHPERKS_VAULT_DIR;
    try{unlinkSync(file)}catch{}
    rmdirSync(path);
  }
});

// The node test runner isolates each test file in its own process.
mock.method(headers, "cookies", async () => ({
  get: (key: string) => ({ value: jar.get(key) }),
  set: (key: string, value: string) => jar.set(key, value),
}));

test.beforeEach(() => {
  jar.clear();
  Object.assign(process.env, env);
});

function request(body: unknown, from = origin) {
  return new Request(`${origin}/api`, {
    method: "POST",
    headers: { origin: from, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("empty server configuration keeps the directory available with integrations disabled", async () => {
  for (const name of Object.keys(env)) delete process.env[name];
  const session = await import("../app/api/session/route");
  const login = await import("../app/api/admin/login/route");
  const start = await import("../app/api/auth/x/route");
  assert.deepEqual(await (await session.GET()).json(), {
    user: null, premium: false, configured: { x: false, saved: false, stripe: false },
  });
  assert.equal((await login.POST(request({ password }))).status, 503);
  assert.equal((await start.GET(new Request(origin))).status, 503);
});

test("owner boundary, origin enforcement, fixed masks and staged-only live credentials", async () => {
  const login = await import("../app/api/admin/login/route");
  const logout = await import("../app/api/admin/logout/route");
  const settings = await import("../app/api/admin/settings/route");
  assert.equal((await settings.GET()).status, 401);
  assert.equal((await settings.POST(request({ id: "app" }))).status, 401);
  assert.equal((await login.POST(request({ password }, "https://wrong.test"))).status, 403);
  assert.equal((await login.POST(request({ password: "wrong" }))).status, 401);
  assert.equal((await login.POST(request({ password }))).status, 200);
  assert.ok(jar.get("__Host-launchperks-owner"));
  const response = await settings.GET();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control")!, /no-store/);
  const text = await response.text();
  for (const value of [secret, password, marker, env.MONGODB_URI, env.CONTACT_EMAIL]) {
    assert.ok(!text.includes(value));
  }
  assert.match(text, /••••••••/);
  assert.equal((await settings.POST(request({ id: "live" }))).status, 400);
  assert.equal((await settings.POST(request({ id: "app" }))).status, 200);
  process.env.OWNER_PASSWORD = nonce();
  assert.equal((await settings.GET()).status, 401);
  process.env.OWNER_PASSWORD = password;
  assert.equal((await logout.POST(request({}))).status, 200);
  assert.equal((await settings.GET()).status, 401);
});

test("extra credentials are optional, presence-only and cannot be tested", async t => {
  const { settings } = await import("../lib/server/settings");
  const route = await import("../app/api/admin/settings/route");
  const login = await import("../app/api/admin/login/route");
  const send = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected request"); });
  const extra = () => settings().find(service => service.id === "extra")!;
  assert.equal(extra().testable, false);
  assert.equal(extra().configured, true);
  assert.deepEqual(extra().fields, [
    { name: "EXTRA_API_KEY", configured: true, masked: "••••••••" },
    { name: "EXTRA_API_SECRET", configured: true, masked: "••••••••" },
  ]);
  await login.POST(request({ password }));
  const text = await (await route.GET()).text();
  assert.ok(!text.includes(env.EXTRA_API_KEY) && !text.includes(env.EXTRA_API_SECRET));
  assert.equal((await route.POST(request({ id: "extra" }))).status, 400);
  process.env.EXTRA_API_SECRET = " ";
  assert.equal(extra().configured, false);
  delete process.env.EXTRA_API_KEY;
  assert.ok(extra().fields.every(field => !field.configured));
  assert.equal(send.mock.callCount(), 0);
});

test("premium is gated by an atomic per-account grant; replays do not replace it", async t => {
  const { GET } = await import("../app/api/premium/route");
  const { grantPremium } = await import("../lib/server/db");
  const grants = new Map<string, { eventId: string }>();
  t.mock.method(MongoClient.prototype, "db", () => ({
    collection: (name: string) => {
      assert.equal(name, "testPremium");
      return {
        findOne: ({ _id }: { _id: string }) => grants.get(_id),
        updateOne({ _id }: { _id: string }, update: { $setOnInsert: { eventId: string } }, options: object) {
          assert.deepEqual(options, { upsert: true });
          assert.deepEqual(Object.keys(update), ["$setOnInsert"]);
          if (!grants.has(_id)) grants.set(_id, update.$setOnInsert);
        },
      };
    },
  }));
  assert.equal((await GET()).status, 403);
  const login = (id: string) => jar.set("__Host-launchperks-user",
    sign(secret, "user", { id, username: "tester", name: "Alex" }, 60));
  login("123");
  assert.equal((await GET()).status, 403);
  await grantPremium("123", "checkout", "first");
  await grantPremium("123", "checkout", "first");
  await grantPremium("123", "checkout", "second");
  assert.equal(grants.size, 1);
  assert.equal(grants.get("123")?.eventId, "first");
  const { lists } = await (await GET()).json();
  assert.ok(lists.length > 1);
  for (const list of lists) {
    assert.ok(list.ids.length > 1);
    for (const id of list.ids) assert.ok(offers.some(offer => offer.id === id));
  }
  login("456");
  assert.equal((await GET()).status, 403);
});

test("saves accept only known IDs, use account-scoped set updates and conceal driver errors", async t => {
  const saved = await import("../app/api/saved/route");
  const id = offers[0].id;
  assert.equal((await saved.GET()).status, 401);
  jar.set("__Host-launchperks-user", sign(secret, "user", { id: "42", username: "alex", name: "Alex" }, 60));
  assert.equal((await saved.PUT(request({ id, saved: true, userId: "99" }))).status, 400);
  assert.equal((await saved.PUT(request({ id: "unknown", saved: true }))).status, 400);
  const updates = t.mock.fn(() => ({ ids: [id] }));
  t.mock.method(MongoClient.prototype, "db", () => ({
    collection: () => ({
      findOneAndUpdate: updates,
      findOne: () => { throw new Error(marker); },
    }),
  }));
  assert.deepEqual(await (await saved.PUT(request({ id, saved: true }))).json(), { ids: [id] });
  await saved.PUT(request({ id, saved: false }));
  assert.deepEqual(updates.mock.calls.map(call => call.arguments), [
    [{ _id: "42" }, { $addToSet: { ids: id } }, { upsert: true, returnDocument: "after" }],
    [{ _id: "42" }, { $pull: { ids: id } }, { upsert: false, returnDocument: "after" }],
  ]);
  const failure = await saved.GET();
  assert.equal(failure.status, 503);
  assert.ok(!(await failure.text()).includes(marker));
});
