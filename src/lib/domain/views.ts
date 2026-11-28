import { getRetailer } from "@/data/retailers";
import { evaluate, type Evaluation } from "./evaluate";
import type {
  ActivityEvent,
  Cents,
  Claim,
  PriceObservation,
  Product,
  Purchase,
  PurchaseItem,
  Retailer,
  Skip,
} from "./types";

/** Everything the app persists. Retailers/policies are static data, not state. */
export interface DataState {
  products: Product[];
  purchases: Purchase[];
  items: PurchaseItem[];
  observations: PriceObservation[];
  claims: Claim[];
  skips: Record<string, Skip>;
  activity: ActivityEvent[];
}

/** A purchase item joined with everything needed to render or decide on it. */
export interface ItemView {
  item: PurchaseItem;
  purchase: Purchase;
  product: Product;
  retailer: Retailer;
  claim?: Claim;
  skip?: Skip;
  evaluation: Evaluation;
  /** Skipped and not yet due to resurface (PRD §8). */
  hiddenBySkip: boolean;
  /** Amount to show for a claim: live while it's still being prepared. */
  claimAmount: Cents;
}

/**
 * A skipped opportunity comes back when the potential savings grow, or when the
 * window is about to close (2 days or fewer) and it was skipped before that.
 */
export function isHiddenBySkip(skip: Skip | undefined, e: Evaluation): boolean {
  if (!skip) return false;
  if (e.potentialSavings > skip.savingsAtSkip) return false;
  if (e.daysLeft <= 2 && skip.daysLeftAtSkip > 2) return false;
  return true;
}

export function buildViews(data: DataState, now: Date): ItemView[] {
  const products = new Map(data.products.map((p) => [p.id, p]));
  const purchases = new Map(data.purchases.map((p) => [p.id, p]));
  const claims = new Map(data.claims.map((c) => [c.itemId, c]));
  const obsByProduct = new Map<string, PriceObservation[]>();
  for (const o of data.observations) {
    const list = obsByProduct.get(o.productId);
    if (list) list.push(o);
    else obsByProduct.set(o.productId, [o]);
  }

  const views: ItemView[] = [];
  for (const item of data.items) {
    const purchase = purchases.get(item.purchaseId);
    const product = products.get(item.productId);
    if (!purchase || !product) continue;
    const retailer = getRetailer(purchase.retailerId);
    const claim = claims.get(item.id);
    const evaluation = evaluate({
      item,
      purchase,
      product,
      retailer,
      observations: obsByProduct.get(product.id) ?? [],
      claim,
      now,
    });
    const skip = data.skips[item.id];
    views.push({
      item,
      purchase,
      product,
      retailer,
      claim,
      skip,
      evaluation,
      hiddenBySkip: isHiddenBySkip(skip, evaluation),
      claimAmount:
        claim?.state === "CLAIM_READY"
          ? Math.max(evaluation.potentialSavings, 0) || claim.amount
          : claim?.recoveredAmount ?? claim?.amount ?? 0,
    });
  }
  return views;
}

/** Cards for the swipe deck: urgent first (≤2 days left), then biggest savings. */
export function deckItems(views: ItemView[]): ItemView[] {
  return views
    .filter(
      (v) =>
        (v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP") &&
        !v.hiddenBySkip,
    )
    .sort((a, b) => {
      const ua = a.evaluation.daysLeft <= 2 ? 0 : 1;
      const ub = b.evaluation.daysLeft <= 2 ? 0 : 1;
      if (ua !== ub) return ua - ub;
      return b.evaluation.potentialSavings - a.evaluation.potentialSavings;
    });
}

export interface Summary {
  potential: Cents;
  opportunityCount: number;
  watchingCount: number;
  claimCount: number;
  expiredCount: number;
  recovered: Cents;
  recoveredCount: number;
  inFlight: Cents;
}

export function summarize(views: ItemView[]): Summary {
  const s: Summary = {
    potential: 0,
    opportunityCount: 0,
    watchingCount: 0,
    claimCount: 0,
    expiredCount: 0,
    recovered: 0,
    recoveredCount: 0,
    inFlight: 0,
  };
  for (const v of views) {
    const st = v.evaluation.state;
    if (st === "ELIGIBLE" || st === "PRICE_DROP") {
      s.potential += v.evaluation.potentialSavings;
      s.opportunityCount += 1;
    } else if (st === "MONITORING" || st === "NOT_ELIGIBLE") {
      s.watchingCount += 1;
    } else if (st === "EXPIRED") {
      s.expiredCount += 1;
    } else if (st === "RECOVERED") {
      s.recovered += v.claimAmount;
      s.recoveredCount += 1;
    } else {
      if (st !== "CLAIM_DENIED") s.inFlight += v.claimAmount;
      s.claimCount += 1;
    }
  }
  return s;
}
