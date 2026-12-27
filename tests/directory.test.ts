import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { estimate, filterOffers, selectOffers } from "../lib/directory";
import { offers } from "../lib/offers";

test("every entry has a unique link, local artwork and the terms needed to compare", () => {
  assert.equal(offers.length, 12);
  assert.equal(new Set(offers.map(o => o.id)).size, offers.length);
  for (const offer of offers) {
    assert.ok(existsSync(`public/providers/${offer.id}.svg`));
    assert.equal(new URL(offer.url).protocol, "https:");
    assert.equal(new URL(offer.pricingUrl!).protocol, "https:");
    assert.ok(offer.pricing && offer.eligibility && offer.limits);
    assert.equal(offer.category === "Cloud credits", !!offer.credits);
  }
});

test("search matches terms across provider tags and names, respecting category", () => {
  assert.equal(filterOffers("   OpenAI  chat ", "AI tools", "Featured")[0].id, "chatgpt");
  assert.deepEqual(filterOffers("OpenAI", "Cloud credits", "Featured"), []);
  assert.equal(filterOffers("AWS", "Cloud credits", "Name A–Z").length, 1);
  const sorted = filterOffers("", "All perks", "Highest credits");
  assert.ok(sorted.slice(1).every((o, i) => (o.credits ?? 0) <= (sorted[i].credits ?? 0)));
  assert.deepEqual(filterOffers("", "All perks", "Featured"), offers);
});

test("shared selections preserve order, ignore unknown IDs and collapse duplicates", () => {
  assert.deepEqual(selectOffers(["claude", "invalid", "chatgpt", "claude"]).map(o => o.id), ["claude", "chatgpt"]);
});

test("cloud savings never exceed the award or eligible spend", () => {
  assert.deepEqual(estimate(550, 12, 5000), { spend: 6600, savings: 5000, remaining: 1600 });
  assert.deepEqual(estimate(75.75, 3, 5000), { spend: 227.25, savings: 227.25, remaining: 0 });
  assert.deepEqual(estimate(0, 1, 0), { spend: 0, savings: 0, remaining: 0 });
  assert.equal(estimate(5, 0, 1), null);
  assert.equal(estimate(5, 13, 1), null);
  assert.equal(estimate(5, 1, -1), null);
  assert.equal(estimate(Number.NaN, 1, 1), null);
});
