import type {
  Availability,
  Category,
  Channel,
  ClaimState,
  Condition,
  OpportunityState,
  PriceType,
  ProductIdentifiers,
} from "./types";

export const PRICE_TYPE_LABEL: Record<PriceType, string> = {
  regular: "regular",
  sale: "sale",
  clearance: "clearance",
  coupon: "coupon",
  member: "member-only",
  marketplace: "marketplace",
};

export const CONDITION_LABEL: Record<Condition, string> = {
  new: "new",
  open_box: "open-box",
  refurbished: "refurbished",
  used: "used",
};

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: "In stock",
  limited: "Limited stock",
  out_of_stock: "Out of stock",
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  online: "online",
  in_store: "in store",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  tv: "TV",
  headphones: "Headphones",
  monitor: "Monitor",
  vacuum: "Vacuum",
  robot_vacuum: "Robot vacuum",
  laptop: "Laptop",
  espresso: "Coffee & espresso",
  purifier: "Air purifier",
  desk: "Desk",
  sofa: "Sofa",
  watch: "Smartwatch",
  drill: "Power tool",
  thermostat: "Thermostat",
  console: "Game console",
  speaker: "Speaker & audio",
  other: "Other",
};

export const IDENTIFIER_LABEL: Record<keyof ProductIdentifiers, string> = {
  sku: "SKU",
  upc: "UPC",
  gtin: "GTIN",
  asin: "ASIN",
  retailerProductId: "Item #",
};

/** Identifiers in the order we trust them for matching (PRD §12). */
export const IDENTIFIER_PRIORITY: (keyof ProductIdentifiers)[] = [
  "sku",
  "upc",
  "gtin",
  "asin",
  "retailerProductId",
];

export function primaryIdentifier(
  ids: ProductIdentifiers,
): { key: keyof ProductIdentifiers; label: string; value: string } | undefined {
  for (const key of IDENTIFIER_PRIORITY) {
    const value = ids[key]?.trim();
    if (value) return { key, label: IDENTIFIER_LABEL[key], value };
  }
  return undefined;
}

export const STATE_LABEL: Record<OpportunityState, string> = {
  MONITORING: "Watching",
  PRICE_DROP: "Check match",
  ELIGIBLE: "Price dropped",
  NOT_ELIGIBLE: "Doesn't qualify",
  EXPIRED: "Expired",
  CLAIM_READY: "Claim ready",
  CLAIM_SUBMITTED: "Claim sent",
  CLAIM_APPROVED: "Approved",
  CLAIM_DENIED: "Denied",
  RECOVERED: "Recovered",
};

export const CLAIM_STEPS: { state: ClaimState; label: string }[] = [
  { state: "CLAIM_READY", label: "Prepared" },
  { state: "CLAIM_SUBMITTED", label: "Sent" },
  { state: "CLAIM_APPROVED", label: "Approved" },
  { state: "RECOVERED", label: "Recovered" },
];
