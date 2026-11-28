import { describe, expect, it } from "vitest";
import { getRetailer } from "@/data/retailers";
import { createSeedData } from "@/data/seed";
import { evaluate } from "../evaluate";
import type { PriceObservation, Product, Purchase, PurchaseItem } from "../types";
import { buildViews, deckItems, isHiddenBySkip, summarize } from "../views";

const NOW = new Date(2026, 10, 28, 14, 0); // Nov 28, 2026, 2pm local

function setup(overrides: {
  daysAgo?: number;
  retailerId?: string;
  channel?: Purchase["channel"];
  identifiers?: Product["identifiers"];
  offers?: Partial<PriceObservation>[];
  matchConfirmedAt?: string;
  quantity?: number;
}) {
  const retailer = getRetailer(overrides.retailerId ?? "voltway");
  const purchasedOn = new Date(NOW);
  purchasedOn.setDate(purchasedOn.getDate() - (overrides.daysAgo ?? 5));
  const iso = `${purchasedOn.getFullYear()}-${String(purchasedOn.getMonth() + 1).padStart(2, "0")}-${String(purchasedOn.getDate()).padStart(2, "0")}`;
  const product: Product = {
    id: "p1",
    name: "Test TV",
    shortName: "TV",
    category: "tv",
    identifiers: overrides.identifiers ?? { sku: "123" },
  };
  const purchase: Purchase = {
    id: "pu1",
    retailerId: retailer.id,
    purchasedOn: iso,
    channel: overrides.channel ?? "online",
    source: "manual",
    addedAt: NOW.toISOString(),
  };
  const item: PurchaseItem = {
    id: "i1",
    purchaseId: "pu1",
    productId: "p1",
    quantity: overrides.quantity ?? 1,
    unitPrice: 100000,
    matchConfirmedAt: overrides.matchConfirmedAt,
  };
  const observations: PriceObservation[] = (overrides.offers ?? [{ price: 90000, priceType: "sale" }]).map((o, i) => ({
    id: `o${i}`,
    checkId: "c1",
    productId: "p1",
    retailerId: retailer.id,
    price: 90000,
    currency: "USD",
    observedAt: new Date(NOW.getTime() - 3600_000).toISOString(),
    url: "https://x.example",
    availability: "in_stock",
    condition: "new",
    priceType: "regular",
    ...o,
  }));
  return { item, purchase, product, retailer, observations, now: NOW };
}

describe("evaluate", () => {
  it("flags a qualifying sale price inside the window as ELIGIBLE", () => {
    const e = evaluate(setup({}));
    expect(e.state).toBe("ELIGIBLE");
    expect(e.potentialSavings).toBe(10000);
    expect(e.daysLeft).toBe(9);
    expect(e.checks.every((c) => c.passed)).toBe(true);
  });

  it("multiplies savings by quantity", () => {
    expect(evaluate(setup({ quantity: 2 })).potentialSavings).toBe(20000);
  });

  it("stays MONITORING when no offer is lower", () => {
    const e = evaluate(setup({ offers: [{ price: 100000 }] }));
    expect(e.state).toBe("MONITORING");
    expect(e.potentialSavings).toBe(0);
  });

  it("rejects price types the policy excludes (clearance at Voltway)", () => {
    const e = evaluate(setup({ offers: [{ price: 80000, priceType: "clearance" }] }));
    expect(e.state).toBe("NOT_ELIGIBLE");
    expect(e.reason).toMatch(/doesn't adjust to clearance/);
  });

  it("accepts clearance where the policy allows it (Ridgeline)", () => {
    const e = evaluate(setup({ retailerId: "ridgeline", offers: [{ price: 80000, priceType: "clearance" }] }));
    expect(e.state).toBe("ELIGIBLE");
  });

  it("rejects marketplace sellers, member prices, open-box and out-of-stock", () => {
    for (const offer of [
      { priceType: "marketplace" as const, seller: "Someone" },
      { priceType: "member" as const },
      { priceType: "sale" as const, condition: "open_box" as const },
      { priceType: "sale" as const, availability: "out_of_stock" as const },
    ]) {
      const e = evaluate(setup({ offers: [{ price: 80000, ...offer }] }));
      expect(e.state).toBe("NOT_ELIGIBLE");
    }
  });

  it("uses the best qualifying offer and reports cheaper non-qualifying ones", () => {
    const e = evaluate(
      setup({
        retailerId: "crestmart",
        offers: [
          { price: 90000, priceType: "sale" },
          { price: 85000, priceType: "member" },
        ],
      }),
    );
    expect(e.state).toBe("ELIGIBLE");
    expect(e.bestQualifying?.price).toBe(90000);
    expect(e.nonQualifyingLower?.price).toBe(85000);
  });

  it("requires match confirmation when only the name matched (PRD §12)", () => {
    const e = evaluate(setup({ identifiers: {} }));
    expect(e.state).toBe("PRICE_DROP");
    const confirmed = evaluate(setup({ identifiers: {}, matchConfirmedAt: NOW.toISOString() }));
    expect(confirmed.state).toBe("ELIGIBLE");
  });

  it("rejects channels the policy doesn't cover (Parcelo is online only)", () => {
    const e = evaluate(setup({ retailerId: "parcelo", channel: "in_store" }));
    expect(e.state).toBe("NOT_ELIGIBLE");
  });

  it("expires after the window, with day 0 still eligible", () => {
    expect(evaluate(setup({ daysAgo: 14 })).state).toBe("ELIGIBLE");
    expect(evaluate(setup({ daysAgo: 14 })).daysLeft).toBe(0);
    expect(evaluate(setup({ daysAgo: 15 })).state).toBe("EXPIRED");
  });

  it("ignores observations from before the purchase and only reads the latest check", () => {
    const base = setup({});
    const old: PriceObservation = { ...base.observations[0], id: "old", checkId: "c0", price: 50000, observedAt: new Date(NOW.getTime() - 30 * 86400_000).toISOString() };
    const newer: PriceObservation = { ...base.observations[0], id: "new", checkId: "c2", price: 100000, priceType: "regular", observedAt: new Date(NOW.getTime() - 60_000).toISOString() };
    const e = evaluate({ ...base, observations: [old, ...base.observations, newer] });
    expect(e.state).toBe("MONITORING");
  });

  it("claim state overrides, except an unsent claim after the window closes", () => {
    const claim = { id: "c", itemId: "i1", amount: 10000, createdAt: "", updatedAt: "", history: [] };
    expect(evaluate({ ...setup({}), claim: { ...claim, state: "CLAIM_SUBMITTED" } }).state).toBe("CLAIM_SUBMITTED");
    expect(evaluate({ ...setup({ daysAgo: 20 }), claim: { ...claim, state: "CLAIM_READY" } }).state).toBe("EXPIRED");
    expect(evaluate({ ...setup({ daysAgo: 20 }), claim: { ...claim, state: "RECOVERED" } }).state).toBe("RECOVERED");
  });
});

describe("skips", () => {
  const e = evaluate(setup({}));
  it("hides a skipped opportunity until savings grow or the window nearly closes", () => {
    const skip = { itemId: "i1", skippedAt: "", savingsAtSkip: 10000, daysLeftAtSkip: 9 };
    expect(isHiddenBySkip(skip, e)).toBe(true);
    expect(isHiddenBySkip({ ...skip, savingsAtSkip: 5000 }, e)).toBe(false);
    const nearEnd = evaluate(setup({ daysAgo: 12 }));
    expect(isHiddenBySkip(skip, nearEnd)).toBe(false);
    // Skipped again inside the final 2 days: stays hidden.
    expect(isHiddenBySkip({ ...skip, daysLeftAtSkip: 2 }, nearEnd)).toBe(true);
  });
});

describe("seed data", () => {
  const data = createSeedData(NOW);
  const views = buildViews(data, NOW);
  const byKey = (k: string) => views.find((v) => v.item.id === `itm_${k}`)!;

  it("lands every placeholder purchase in its intended state", () => {
    expect(byKey("tv").evaluation.state).toBe("ELIGIBLE");
    expect(byKey("monitor").evaluation.state).toBe("ELIGIBLE");
    expect(byKey("headphones").evaluation.state).toBe("ELIGIBLE");
    expect(byKey("vacuum").evaluation.state).toBe("PRICE_DROP");
    expect(byKey("espresso").evaluation.state).toBe("NOT_ELIGIBLE");
    expect(byKey("laptop").evaluation.state).toBe("NOT_ELIGIBLE");
    expect(byKey("watch").evaluation.state).toBe("MONITORING");
    expect(byKey("sofa").evaluation.state).toBe("MONITORING");
    expect(byKey("purifier").evaluation.state).toBe("MONITORING");
    expect(byKey("desk").evaluation.state).toBe("CLAIM_SUBMITTED");
    expect(byKey("robot").evaluation.state).toBe("RECOVERED");
    expect(byKey("drill").evaluation.state).toBe("RECOVERED");
    expect(byKey("thermostat").evaluation.state).toBe("EXPIRED");
    expect(byKey("console").evaluation.state).toBe("EXPIRED");
  });

  it("adds up to the PRD's example savings", () => {
    const s = summarize(views);
    expect(byKey("tv").evaluation.potentialSavings + byKey("headphones").evaluation.potentialSavings + byKey("monitor").evaluation.potentialSavings).toBe(28400);
    expect(s.opportunityCount).toBe(4);
    expect(s.recovered).toBe(13000);
  });

  it("orders the deck by urgency then savings", () => {
    const deck = deckItems(views).map((v) => v.product.shortName);
    expect(deck[0]).toBe("TV");
    expect(deck).toHaveLength(4);
  });
});
