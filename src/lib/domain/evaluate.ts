import { addDays, calendarDaysBetween, formatDate, formatDaysLeft, parseISODate, toISODate } from "./dates";
import { CHANNEL_LABEL, CONDITION_LABEL, PRICE_TYPE_LABEL, primaryIdentifier } from "./labels";
import { formatMoney } from "./money";
import type {
  Cents,
  Claim,
  ISODate,
  OpportunityState,
  PriceObservation,
  Product,
  Purchase,
  PurchaseItem,
  Retailer,
} from "./types";

/**
 * OBSERVE → DECIDE (PRD §20).
 *
 * Given a purchase item, the retailer's policy and the latest price snapshot,
 * decide which lifecycle state the item is in and explain why. Pure: no I/O,
 * no clock reads — `now` is passed in.
 */

export type MatchStatus = "exact" | "confirmed" | "name_only";

export type CheckId =
  | "lower_price"
  | "match"
  | "sold_by"
  | "price_type"
  | "condition"
  | "availability"
  | "category"
  | "channel"
  | "window";

export interface Check {
  id: CheckId;
  label: string;
  passed: boolean;
  detail: string;
}

export interface EvaluationInput {
  item: PurchaseItem;
  purchase: Purchase;
  product: Product;
  retailer: Retailer;
  /** Observations for this product (any retailer, any order). */
  observations: PriceObservation[];
  claim?: Claim;
  now: Date;
}

export interface Evaluation {
  state: OpportunityState;
  quantity: number;
  paidUnit: Cents;
  paidTotal: Cents;
  daysSincePurchase: number;
  /** Days left in the adjustment window (0 = last day, negative = closed). */
  daysLeft: number;
  windowEndsOn: ISODate;
  matchStatus: MatchStatus;
  /** Offers from the most recent price check after purchase. */
  offers: PriceObservation[];
  /** The retailer's own new-condition listing, if seen. */
  currentListing?: PriceObservation;
  /** Lowest offer that satisfies the policy (ignoring match + window). */
  bestQualifying?: PriceObservation;
  /** Lowest offer seen below the paid price that does NOT qualify. */
  nonQualifyingLower?: PriceObservation;
  /** The offer the checks describe. */
  focus?: PriceObservation;
  /** Price to show as "Now". */
  displayPrice: Cents;
  /** Potential (not guaranteed) savings across the quantity bought. */
  potentialSavings: Cents;
  checks: Check[];
  /** One-line, plain-language explanation of the state. */
  reason: string;
  lastCheckedAt?: string;
}

export function windowEndsOn(purchasedOn: ISODate, windowDays: number): ISODate {
  return toISODate(addDays(parseISODate(purchasedOn), windowDays));
}

export function matchStatusFor(product: Product, item: PurchaseItem): MatchStatus {
  if (primaryIdentifier(product.identifiers)) return "exact";
  if (item.matchConfirmedAt) return "confirmed";
  return "name_only";
}

/** The newest snapshot of offers seen at this retailer on/after the purchase date. */
export function currentOffers(
  observations: PriceObservation[],
  retailerId: string,
  purchasedOn: ISODate,
): PriceObservation[] {
  const relevant = observations.filter(
    (o) =>
      o.retailerId === retailerId &&
      calendarDaysBetween(purchasedOn, toISODate(new Date(o.observedAt))) >= 0,
  );
  if (relevant.length === 0) return [];
  let latest = relevant[0];
  for (const o of relevant) if (o.observedAt > latest.observedAt) latest = o;
  return relevant.filter((o) => o.checkId === latest.checkId);
}

function isRetailerListing(o: PriceObservation): boolean {
  return o.priceType !== "marketplace" && o.priceType !== "member" && !o.seller && o.condition === "new";
}

function lowest(list: PriceObservation[]): PriceObservation | undefined {
  return list.reduce<PriceObservation | undefined>(
    (min, o) => (!min || o.price < min.price ? o : min),
    undefined,
  );
}

interface CheckContext {
  input: EvaluationInput;
  matchStatus: MatchStatus;
  daysLeft: number;
  endsOn: ISODate;
}

/** Every policy check for one offer, in display order. */
export function checkOffer(offer: PriceObservation, ctx: CheckContext): Check[] {
  const { purchase, product, retailer, item } = ctx.input;
  const policy = retailer.policy;
  const store = retailer.shortName;
  const checks: Check[] = [];

  checks.push({
    id: "lower_price",
    label: "Lower than you paid",
    passed: offer.price < item.unitPrice,
    detail: `${formatMoney(offer.price)} now vs ${formatMoney(item.unitPrice)} you paid`,
  });

  const id = primaryIdentifier(product.identifiers);
  checks.push({
    id: "match",
    label: "Same product",
    passed: ctx.matchStatus !== "name_only",
    detail:
      ctx.matchStatus === "exact" && id
        ? `Matched exactly by ${id.label} ${id.value}`
        : ctx.matchStatus === "confirmed"
          ? "You confirmed it's the same product"
          : "Matched by name only. Confirm it's the same product before claiming",
  });

  const marketplace = offer.priceType === "marketplace" || Boolean(offer.seller);
  if (marketplace) {
    checks.push({
      id: "sold_by",
      label: `Sold by ${store}`,
      passed: false,
      detail: `Sold by ${offer.seller ?? "a marketplace seller"}, not ${store}. Marketplace prices don't qualify`,
    });
  } else {
    const typeOk = policy.qualifyingPriceTypes.includes(offer.priceType);
    const label = PRICE_TYPE_LABEL[offer.priceType];
    checks.push({
      id: "price_type",
      label: "Qualifying price",
      passed: typeOk,
      detail: typeOk
        ? `${store} adjusts to ${label} prices`
        : `${store} doesn't adjust to ${label} prices`,
    });
  }

  const conditionOk = policy.qualifyingConditions.includes(offer.condition);
  checks.push({
    id: "condition",
    label: "Same condition",
    passed: conditionOk,
    detail: conditionOk
      ? `${capitalize(CONDITION_LABEL[offer.condition])}, like the one you bought`
      : `${capitalize(CONDITION_LABEL[offer.condition])} items don't qualify`,
  });

  const inStock = offer.availability !== "out_of_stock";
  checks.push({
    id: "availability",
    label: "In stock",
    passed: inStock,
    detail: inStock
      ? offer.availability === "limited"
        ? "In stock, limited quantities"
        : "Available to buy at this price"
      : "Out-of-stock prices don't qualify",
  });

  if (policy.excludedCategories.includes(product.category)) {
    checks.push({
      id: "category",
      label: "Eligible product type",
      passed: false,
      detail: `${store} excludes this product type from adjustments`,
    });
  }

  const channelOk = policy.eligibleChannels.includes(purchase.channel);
  checks.push({
    id: "channel",
    label: purchase.channel === "online" ? "Bought online" : "Bought in store",
    passed: channelOk,
    detail: channelOk
      ? `${capitalize(CHANNEL_LABEL[purchase.channel])} purchases qualify`
      : `${store} only adjusts ${policy.eligibleChannels.map((c) => CHANNEL_LABEL[c]).join(" and ")} purchases`,
  });

  checks.push({
    id: "window",
    label: "Within the window",
    passed: ctx.daysLeft >= 0,
    detail:
      ctx.daysLeft >= 0
        ? `${store} allows ${policy.windowDays} days. ${formatDaysLeft(ctx.daysLeft)} (until ${formatDate(ctx.endsOn)})`
        : `${store} allows ${policy.windowDays} days. The window closed ${formatDate(ctx.endsOn)}`,
  });

  return checks;
}

/** Qualifies under the retailer's rules, setting aside match confirmation and the window. */
function qualifies(checks: Check[]): boolean {
  return checks.every((c) => c.passed || c.id === "match" || c.id === "window");
}

export function evaluate(input: EvaluationInput): Evaluation {
  const { item, purchase, product, retailer, claim, now } = input;
  const policy = retailer.policy;
  const daysSincePurchase = calendarDaysBetween(purchase.purchasedOn, now);
  const daysLeft = policy.windowDays - daysSincePurchase;
  const endsOn = windowEndsOn(purchase.purchasedOn, policy.windowDays);
  const matchStatus = matchStatusFor(product, item);
  const ctx: CheckContext = { input, matchStatus, daysLeft, endsOn };

  const offers = currentOffers(input.observations, retailer.id, purchase.purchasedOn);
  const currentListing = lowest(offers.filter(isRetailerListing));
  const lower = offers.filter((o) => o.price < item.unitPrice);

  const graded = lower.map((offer) => ({ offer, checks: checkOffer(offer, ctx) }));
  const qualifying = graded.filter((g) => qualifies(g.checks));
  const best = qualifying.reduce<(typeof graded)[number] | undefined>(
    (min, g) => (!min || g.offer.price < min.offer.price ? g : min),
    undefined,
  );
  const nonQualifying = graded.filter((g) => !qualifies(g.checks));
  const lowestNonQualifying = nonQualifying.reduce<(typeof graded)[number] | undefined>(
    (min, g) => (!min || g.offer.price < min.offer.price ? g : min),
    undefined,
  );
  const nonQualifyingLower =
    lowestNonQualifying && (!best || lowestNonQualifying.offer.price < best.offer.price)
      ? lowestNonQualifying.offer
      : undefined;

  const potentialSavings = best ? (item.unitPrice - best.offer.price) * item.quantity : 0;

  // ---- lifecycle state -----------------------------------------------------
  let state: OpportunityState;
  if (claim) {
    state = claim.state === "CLAIM_READY" && daysLeft < 0 ? "EXPIRED" : claim.state;
  } else if (daysLeft < 0) {
    state = "EXPIRED";
  } else if (best) {
    state = matchStatus === "name_only" ? "PRICE_DROP" : "ELIGIBLE";
  } else if (lowestNonQualifying) {
    state = "NOT_ELIGIBLE";
  } else {
    state = "MONITORING";
  }

  const focusGraded =
    best ?? lowestNonQualifying ?? (currentListing ? { offer: currentListing, checks: checkOffer(currentListing, ctx) } : undefined);

  const displayPrice = best?.offer.price ?? currentListing?.price ?? lowestNonQualifying?.offer.price ?? item.unitPrice;

  const evaluation: Evaluation = {
    state,
    quantity: item.quantity,
    paidUnit: item.unitPrice,
    paidTotal: item.unitPrice * item.quantity,
    daysSincePurchase,
    daysLeft,
    windowEndsOn: endsOn,
    matchStatus,
    offers,
    currentListing,
    bestQualifying: best?.offer,
    nonQualifyingLower,
    focus: focusGraded?.offer,
    displayPrice,
    potentialSavings,
    checks: focusGraded?.checks ?? [],
    reason: "",
    lastCheckedAt: offers[0]?.observedAt,
  };
  evaluation.reason = explain(evaluation, input, focusGraded?.checks ?? []);
  return evaluation;
}

function explain(e: Evaluation, input: EvaluationInput, checks: Check[]): string {
  const { retailer, claim } = input;
  const store = retailer.shortName;
  const firstFail = checks.find((c) => !c.passed && c.id !== "lower_price");
  switch (e.state) {
    case "ELIGIBLE":
      return `${store} adjusts ${PRICE_TYPE_LABEL[e.bestQualifying!.priceType]} prices within ${retailer.policy.windowDays} days of purchase.`;
    case "PRICE_DROP":
      return "We matched this by name only. Confirm it's the same product to claim it.";
    case "NOT_ELIGIBLE":
      return firstFail ? `${firstFail.detail}.` : "This lower price doesn't meet the retailer's rules.";
    case "MONITORING":
      if (e.currentListing && e.currentListing.price > e.paidUnit)
        return `Now ${formatMoney(e.currentListing.price)}, higher than you paid. We'll keep watching.`;
      return `No lower price yet. We'll keep watching until ${formatDate(e.windowEndsOn)}.`;
    case "EXPIRED":
      if (claim?.state === "CLAIM_READY")
        return `The window closed ${formatDate(e.windowEndsOn)} before the claim was sent.`;
      return `${store}'s ${retailer.policy.windowDays}-day window closed ${formatDate(e.windowEndsOn)}.`;
    case "CLAIM_READY":
      return `Your claim is ready to send to ${store}.`;
    case "CLAIM_SUBMITTED":
      return `Waiting for ${store} to respond.`;
    case "CLAIM_APPROVED":
      return `${store} approved it. The refund is on its way.`;
    case "CLAIM_DENIED":
      return `${store} declined this adjustment.`;
    case "RECOVERED":
      return "Money's back in your account.";
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** States where the user can act to get money back. */
export function isOpportunity(state: OpportunityState): boolean {
  return state === "ELIGIBLE" || state === "PRICE_DROP";
}

export function isActiveClaim(state: OpportunityState): boolean {
  return (
    state === "CLAIM_READY" ||
    state === "CLAIM_SUBMITTED" ||
    state === "CLAIM_APPROVED" ||
    state === "CLAIM_DENIED"
  );
}

/** Still inside the window and being watched, with no actionable drop. */
export function isWatching(state: OpportunityState): boolean {
  return state === "MONITORING" || state === "NOT_ELIGIBLE";
}
