/**
 * Core data model (PRD §19). Everything is stored in the browser for the MVP;
 * the shapes are chosen so they can move to PostgreSQL unchanged.
 *
 * Money is always integer cents. Purchase dates are local calendar dates
 * (YYYY-MM-DD); event timestamps are ISO date-times.
 */

export type Cents = number;
export type ISODate = string;
export type ISODateTime = string;

export type Channel = "online" | "in_store";

/** PRD §13 — the kinds of prices we distinguish. */
export type PriceType =
  | "regular"
  | "sale"
  | "clearance"
  | "coupon"
  | "member"
  | "marketplace";

export type Condition = "new" | "open_box" | "refurbished" | "used";
export type Availability = "in_stock" | "limited" | "out_of_stock";

export type Category =
  | "tv"
  | "headphones"
  | "monitor"
  | "vacuum"
  | "robot_vacuum"
  | "laptop"
  | "espresso"
  | "purifier"
  | "desk"
  | "sofa"
  | "watch"
  | "drill"
  | "thermostat"
  | "console"
  | "speaker"
  | "other";

// ---------------------------------------------------------------------------
// Retailers & policies — data, not code (PRD §11)
// ---------------------------------------------------------------------------

export type ClaimMethodType = "online_chat" | "online_form" | "email" | "in_store";

export interface ClaimMethod {
  type: ClaimMethodType;
  /** Short instruction, e.g. "Start a chat and choose “Price adjustment”". */
  label: string;
  /** Where to go: a URL, email address or place. */
  destination: string;
}

export interface AdjustmentPolicy {
  id: string;
  retailerId: string;
  name: string;
  windowDays: number;
  eligibleChannels: Channel[];
  qualifyingPriceTypes: PriceType[];
  qualifyingConditions: Condition[];
  excludedCategories: Category[];
  /** Human-readable exclusions shown to the user. */
  exclusions: string[];
  requiredDocumentation: string[];
  claimMethod: ClaimMethod;
  /** How the retailer confirms and pays out an approved adjustment. */
  verification: string;
  lastReviewed: ISODate;
}

export interface Retailer {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  /** Brand color for the retailer mark. */
  color: string;
  website: string;
  policy: AdjustmentPolicy;
}

// ---------------------------------------------------------------------------
// Purchases & products
// ---------------------------------------------------------------------------

export interface ProductIdentifiers {
  sku?: string;
  upc?: string;
  gtin?: string;
  asin?: string;
  retailerProductId?: string;
}

/** Canonical product identity. */
export interface Product {
  id: string;
  name: string;
  /** Used in sentences: "Your {headphones} dropped $50." */
  shortName: string;
  brand?: string;
  variant?: string;
  category: Category;
  identifiers: ProductIdentifiers;
}

export type PurchaseSource = "sample" | "manual" | "receipt";

/** A transaction. Deliberately minimal: no payment details, no addresses. */
export interface Purchase {
  id: string;
  retailerId: string;
  orderNumber?: string;
  purchasedOn: ISODate;
  channel: Channel;
  source: PurchaseSource;
  addedAt: ISODateTime;
}

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  productId: string;
  quantity: number;
  unitPrice: Cents;
  /** Set when the user confirms a name-only match is the same product. */
  matchConfirmedAt?: ISODateTime;
}

// ---------------------------------------------------------------------------
// Price monitoring (PRD §12–13)
// ---------------------------------------------------------------------------

export interface PriceObservation {
  id: string;
  /** Observations from one price check share a checkId (one snapshot of all offers). */
  checkId: string;
  productId: string;
  retailerId: string;
  price: Cents;
  currency: "USD";
  observedAt: ISODateTime;
  url: string;
  availability: Availability;
  condition: Condition;
  priceType: PriceType;
  /** Marketplace seller name, when not sold by the retailer itself. */
  seller?: string;
}

// ---------------------------------------------------------------------------
// Opportunities & claims (PRD §10)
// ---------------------------------------------------------------------------

export type ClaimState =
  | "CLAIM_READY"
  | "CLAIM_SUBMITTED"
  | "CLAIM_APPROVED"
  | "CLAIM_DENIED"
  | "RECOVERED";

export type OpportunityState =
  | "MONITORING"
  | "PRICE_DROP"
  | "ELIGIBLE"
  | "NOT_ELIGIBLE"
  | "EXPIRED"
  | ClaimState;

export interface ClaimHistoryEntry {
  state: ClaimState;
  at: ISODateTime;
}

export interface Claim {
  id: string;
  itemId: string;
  state: ClaimState;
  /** Amount requested. Live-updated while CLAIM_READY, frozen on submit. */
  amount: Cents;
  /** Amount actually received once RECOVERED. */
  recoveredAmount?: Cents;
  /** The price observation the claim is based on. */
  observationId?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  history: ClaimHistoryEntry[];
}

export interface Skip {
  itemId: string;
  skippedAt: ISODateTime;
  savingsAtSkip: Cents;
  daysLeftAtSkip: number;
}

export type ActivityKind =
  | "opportunity_found"
  | "price_dropped"
  | "price_drop_unverified"
  | "price_drop_not_eligible"
  | "price_recovered"
  | "window_closing"
  | "window_closed"
  | "claim_ready"
  | "claim_submitted"
  | "claim_approved"
  | "claim_denied"
  | "recovered"
  | "purchase_added"
  | "check_quiet";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  at: ISODateTime;
  itemId?: string;
  title: string;
  detail?: string;
  amount?: Cents;
}
