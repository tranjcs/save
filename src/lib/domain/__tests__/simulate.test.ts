import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { diffActivity } from "../activity";
import { canTransition, claimStepIndex } from "../claims";
import { prepareClaim } from "../claim-message";
import { runPriceCheck, seededRng } from "../simulate";
import { buildViews } from "../views";

const NOW = new Date(2026, 10, 28, 14, 0);

describe("runPriceCheck", () => {
  it("only checks watched items and always surfaces something new", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const data = createSeedData(NOW);
      const later = new Date(NOW.getTime() + 60_000);
      const result = runPriceCheck(data, later, seededRng(seed));
      // 14 seeded items: 2 recovered, 1 submitted, 2 expired are not re-checked.
      expect(result.checked).toBe(9);
      const before = buildViews(data, later);
      const after = buildViews({ ...data, observations: [...data.observations, ...result.observations] }, later);
      const events = diffActivity(before, after, later);
      const gained = after.some((v) => {
        const b = before.find((x) => x.item.id === v.item.id)!;
        return (v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP") &&
          v.evaluation.potentialSavings > b.evaluation.potentialSavings;
      });
      expect(gained, `seed ${seed}`).toBe(true);
      expect(events.length).toBeGreaterThan(0);
      for (const o of result.observations) expect(o.price).toBeGreaterThan(0);
    }
  });
});

describe("diffActivity", () => {
  it("warns the day before an opportunity's window closes and when it closes", () => {
    const data = createSeedData(NOW);
    const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);
    // Monitor at Parcelo: bought 3 days ago, 7-day window → 4 days left.
    const at3 = buildViews(data, day(2));
    const at4 = buildViews(data, day(3));
    const closing = diffActivity(at3, at4, day(3)).filter((e) => e.itemId === "itm_monitor");
    expect(closing.map((e) => e.kind)).toContain("window_closing");
    const closed = diffActivity(buildViews(data, day(4)), buildViews(data, day(5)), day(5)).filter((e) => e.itemId === "itm_monitor");
    expect(closed[0]?.title).toMatch(/window closed/);
  });
});

describe("claims", () => {
  it("follows the PRD lifecycle", () => {
    expect(canTransition("CLAIM_READY", "CLAIM_SUBMITTED")).toBe(true);
    expect(canTransition("CLAIM_READY", "RECOVERED")).toBe(false);
    expect(canTransition("CLAIM_APPROVED", "RECOVERED")).toBe(true);
    expect(claimStepIndex("RECOVERED")).toBe(3);
  });

  it("prepares a message with the facts a retailer needs", () => {
    const views = buildViews(createSeedData(NOW), NOW);
    const tv = views.find((v) => v.item.id === "itm_tv")!;
    const prepared = prepareClaim(tv);
    expect(prepared.message).toContain("SKU 6501234");
    expect(prepared.message).toContain("VW-48213-77");
    expect(prepared.message).toContain("$1,079.99");
    expect(prepared.message).toContain("$120.00");
  });
});

describe("canonicalPath", async () => {
  const { canonicalPath } = await import("@/lib/use-canonical-pathname");
  it("strips the internal device prefix only", () => {
    expect(canonicalPath("/mobile")).toBe("/");
    expect(canonicalPath("/mobile/add")).toBe("/add");
    expect(canonicalPath("/desktop/purchases/itm_tv")).toBe("/purchases/itm_tv");
    expect(canonicalPath("/purchases")).toBe("/purchases");
    expect(canonicalPath("/mobiles")).toBe("/mobiles");
  });
});
