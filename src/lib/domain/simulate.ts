import { uid } from "./ids";
import { primaryIdentifier } from "./labels";
import { retailRound } from "./money";
import type { Cents, OpportunityState, PriceObservation, PriceType, Product, Retailer } from "./types";
import { buildViews, type DataState, type ItemView } from "./views";

/**
 * Demo-only price monitor. In production this is the Python/Playwright
 * service (PRD §18); here it produces plausible snapshots so the
 * OBSERVE → DECIDE → NOTIFY loop can be seen end to end.
 */

export type Rng = () => number;

/** Deterministic PRNG for tests (mulberry32). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MARKETPLACE_SELLERS = ["GadgetHub Outlet", "PrimeDeals Direct", "TopShelf Resale", "Northgate Liquidators"];

/** States in which we keep checking prices. */
const WATCHED: OpportunityState[] = ["MONITORING", "NOT_ELIGIBLE", "ELIGIBLE", "PRICE_DROP", "CLAIM_READY"];

export function listingUrl(retailer: Retailer, product: Product): string {
  const id = primaryIdentifier(product.identifiers)?.value ?? product.id;
  return `https://${retailer.website}/p/${encodeURIComponent(id)}`;
}

function between(rng: Rng, min: number, max: number) {
  return min + (max - min) * rng();
}

function priceStyle(paid: Cents): "99" | "00" {
  return paid % 100 === 99 ? "99" : "00";
}

interface Target {
  view: ItemView;
  paid: Cents;
}

/** One snapshot of offers for a product, given the previous snapshot. */
function nextSnapshot(
  target: Target,
  rng: Rng,
  now: Date,
  checkId: string,
  force: "drop" | null,
): PriceObservation[] {
  const { view, paid } = target;
  const { product, retailer, evaluation } = view;
  const prev = evaluation.offers;
  const prevMain = prev.find((o) => o.priceType !== "marketplace" && o.priceType !== "member" && !o.seller && o.condition === "new");
  const mainPrice = prevMain?.price ?? paid;
  const mainType: PriceType = prevMain?.priceType ?? "regular";
  const style = priceStyle(paid);
  const floor = Math.round(paid * 0.5);
  const url = listingUrl(retailer, product);
  const base = {
    checkId,
    productId: product.id,
    retailerId: retailer.id,
    currency: "USD" as const,
    observedAt: now.toISOString(),
    url,
  };

  let price = mainPrice;
  let type: PriceType = mainType;
  const extras: PriceObservation[] = [];
  // Sales tend to stick around between checks; full-price items move more.
  const onSale = mainPrice < paid;
  const [keep, drop, rise] = onSale ? [0.7, 0.88, 0.94] : [0.4, 0.7, 0.85];
  const roll = force === "drop" ? (keep + drop) / 2 : rng();

  if (roll < keep) {
    // unchanged
  } else if (roll < drop) {
    price = Math.max(floor, retailRound(mainPrice * (1 - between(rng, 0.05, 0.15)), style));
    if (price >= mainPrice) price = Math.max(floor, mainPrice - (style === "99" ? 1000 : 1000));
    type = mainType === "clearance" ? "clearance" : price < paid ? "sale" : "regular";
  } else if (roll < rise) {
    if (mainPrice < paid) {
      price = paid; // the sale ended
      type = "regular";
    } else {
      price = retailRound(mainPrice * (1 + between(rng, 0.03, 0.06)), style) + (style === "99" ? 100 : 0);
      type = "regular";
    }
  } else {
    // A lower price appears that the policy won't honour.
    const kind = rng();
    if (kind < 0.5) {
      extras.push({
        ...base,
        id: uid("obs"),
        price: Math.max(floor, retailRound(paid * (1 - between(rng, 0.1, 0.2)), style)),
        availability: "in_stock",
        condition: "new",
        priceType: "marketplace",
        seller: MARKETPLACE_SELLERS[Math.floor(rng() * MARKETPLACE_SELLERS.length)],
      });
    } else {
      extras.push({
        ...base,
        id: uid("obs"),
        price: Math.max(floor, retailRound(paid * (1 - between(rng, 0.15, 0.25)), style)),
        availability: "limited",
        condition: "open_box",
        priceType: mainType === "clearance" ? "clearance" : "sale",
      });
    }
  }

  // Previously seen side offers usually stick around.
  for (const o of prev) {
    if (o === prevMain) continue;
    if (extras.some((e) => e.priceType === o.priceType && e.condition === o.condition)) continue;
    if (rng() < 0.7) extras.push({ ...o, ...base, id: uid("obs") });
  }

  return [
    {
      ...base,
      id: uid("obs"),
      price,
      availability: rng() < 0.1 ? "limited" : "in_stock",
      condition: "new",
      priceType: type,
    },
    ...extras,
  ];
}

export interface PriceCheckResult {
  observations: PriceObservation[];
  checked: number;
}

/**
 * Check every watched product once. Guarantees the demo shows something
 * interesting: if nothing improved, one watched item with an exact match drops.
 */
export function runPriceCheck(data: DataState, now: Date, rng: Rng = Math.random): PriceCheckResult {
  const before = buildViews(data, now);
  const seen = new Set<string>();
  const targets: Target[] = [];
  for (const view of before) {
    if (!WATCHED.includes(view.evaluation.state)) continue;
    const key = `${view.product.id}@${view.retailer.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({ view, paid: view.item.unitPrice });
  }

  const checkId = uid("chk");
  let observations = targets.flatMap((t) => nextSnapshot(t, rng, now, checkId, null));

  const improved = (obs: PriceObservation[]) => {
    const after = buildViews({ ...data, observations: [...data.observations, ...obs] }, now);
    const prev = new Map(before.map((v) => [v.item.id, v.evaluation.potentialSavings]));
    return after.some(
      (v) =>
        (v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP") &&
        v.evaluation.potentialSavings > (prev.get(v.item.id) ?? 0),
    );
  };

  if (targets.length > 0 && !improved(observations)) {
    const candidates = targets.filter(
      (t) =>
        (t.view.evaluation.state === "MONITORING" || t.view.evaluation.state === "NOT_ELIGIBLE") &&
        t.view.evaluation.matchStatus !== "name_only" &&
        t.view.retailer.policy.qualifyingPriceTypes.includes("sale"),
    );
    const pick = candidates[Math.floor(rng() * candidates.length)];
    if (pick) {
      observations = [
        ...observations.filter((o) => o.productId !== pick.view.product.id),
        ...nextSnapshot(
          // Force a qualifying sale off the paid price.
          { ...pick, view: { ...pick.view, evaluation: { ...pick.view.evaluation, offers: [] } } },
          rng,
          now,
          checkId,
          "drop",
        ),
      ];
    }
  }

  return { observations, checked: targets.length };
}
