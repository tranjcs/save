import { getRetailer } from "@/data/retailers";
import { addDays, toISODate } from "@/lib/domain/dates";
import { listingUrl } from "@/lib/domain/simulate";
import type {
  ActivityEvent,
  ActivityKind,
  Availability,
  Cents,
  Channel,
  Claim,
  ClaimState,
  Condition,
  PriceObservation,
  PriceType,
  Product,
  Purchase,
  PurchaseItem,
} from "@/lib/domain/types";
import type { DataState } from "@/lib/domain/views";

/**
 * Placeholder purchases. Dates are relative to "now" so adjustment windows are
 * always in a realistic state, whatever day the demo is opened.
 */

interface OfferSpec {
  price: Cents;
  priceType?: PriceType;
  condition?: Condition;
  availability?: Availability;
  seller?: string;
}

interface CheckSpec {
  /** Days before now; omit for a check earlier today (see minutesAgo). */
  daysAgo?: number;
  minutesAgo?: number;
  offers: OfferSpec[];
}

interface SeedSpec {
  key: string;
  product: Omit<Product, "id">;
  retailerId: string;
  channel: Channel;
  daysAgo: number;
  unitPrice: Cents;
  quantity?: number;
  orderNumber?: string;
  source?: Purchase["source"];
  checks: CheckSpec[];
  claim?: { steps: { state: ClaimState; daysAgo: number }[]; amount: Cents };
}

const SPECS: SeedSpec[] = [
  {
    key: "tv",
    product: {
      name: "Lumen 65″ OLED 4K TV",
      shortName: "TV",
      brand: "Lumen",
      category: "tv",
      identifiers: { sku: "6501234", upc: "840031265012" },
    },
    retailerId: "voltway",
    channel: "online",
    daysAgo: 7,
    unitPrice: 119999,
    orderNumber: "VW-48213-77",
    checks: [
      { daysAgo: 3, offers: [{ price: 119999 }] },
      { minutesAgo: 95, offers: [{ price: 107999, priceType: "sale" }] },
    ],
  },
  {
    key: "monitor",
    product: {
      name: "Kestrel 27″ 4K Monitor",
      shortName: "monitor",
      brand: "Kestrel",
      category: "monitor",
      identifiers: { asin: "B0KST27UHD" },
    },
    retailerId: "parcelo",
    channel: "online",
    daysAgo: 3,
    unitPrice: 59900,
    orderNumber: "112-4839201-7765",
    checks: [{ minutesAgo: 240, offers: [{ price: 48500, priceType: "sale" }] }],
  },
  {
    key: "headphones",
    product: {
      name: "Aria Max Wireless Headphones",
      shortName: "headphones",
      brand: "Aria",
      variant: "Graphite",
      category: "headphones",
      identifiers: { upc: "195949123456" },
    },
    retailerId: "crestmart",
    channel: "in_store",
    daysAgo: 4,
    unitPrice: 24999,
    orderNumber: "CM-2291-0045",
    checks: [
      {
        daysAgo: 1,
        offers: [
          { price: 19999, priceType: "sale" },
          { price: 18999, priceType: "member" },
        ],
      },
      {
        minutesAgo: 75,
        offers: [
          { price: 19999, priceType: "sale" },
          { price: 18999, priceType: "member" },
        ],
      },
    ],
  },
  {
    key: "vacuum",
    product: {
      name: "Vireo Cordless Stick Vacuum",
      shortName: "vacuum",
      brand: "Vireo",
      category: "vacuum",
      identifiers: {},
    },
    retailerId: "crestmart",
    channel: "online",
    daysAgo: 5,
    unitPrice: 69999,
    orderNumber: "CM-7710-3382",
    source: "manual",
    checks: [
      { daysAgo: 1, offers: [{ price: 64999, priceType: "sale" }] },
      { minutesAgo: 60, offers: [{ price: 64999, priceType: "sale" }] },
    ],
  },
  {
    key: "espresso",
    product: {
      name: "Drift Espresso Machine",
      shortName: "espresso machine",
      brand: "Drift",
      category: "espresso",
      identifiers: { sku: "LH-30418" },
    },
    retailerId: "larkhill",
    channel: "online",
    daysAgo: 9,
    unitPrice: 44900,
    orderNumber: "LH-100482",
    checks: [
      { daysAgo: 2, offers: [{ price: 39900, priceType: "clearance" }] },
      { minutesAgo: 120, offers: [{ price: 39900, priceType: "clearance" }] },
    ],
  },
  {
    key: "laptop",
    product: {
      name: "Nimbus Air 13″ Laptop",
      shortName: "laptop",
      brand: "Nimbus",
      variant: "Midnight · 16 GB · 512 GB",
      category: "laptop",
      identifiers: { sku: "6578110" },
    },
    retailerId: "voltway",
    channel: "online",
    daysAgo: 8,
    unitPrice: 109900,
    orderNumber: "VW-48107-12",
    checks: [
      {
        minutesAgo: 90,
        offers: [
          { price: 109900 },
          { price: 99900, priceType: "marketplace", seller: "GadgetHub Outlet" },
        ],
      },
    ],
  },
  {
    key: "watch",
    product: {
      name: "Pulse 2 Smartwatch",
      shortName: "smartwatch",
      brand: "Pulse",
      category: "watch",
      identifiers: { upc: "810042170023" },
    },
    retailerId: "crestmart",
    channel: "in_store",
    daysAgo: 2,
    unitPrice: 29999,
    orderNumber: "CM-2307-1189",
    checks: [{ minutesAgo: 80, offers: [{ price: 29999 }] }],
  },
  {
    key: "sofa",
    product: {
      name: "Cove 3-Seat Sofa",
      shortName: "sofa",
      brand: "Cove",
      variant: "Oat linen",
      category: "sofa",
      identifiers: { sku: "LH-22091" },
    },
    retailerId: "larkhill",
    channel: "online",
    daysAgo: 11,
    unitPrice: 129900,
    orderNumber: "LH-100377",
    checks: [{ minutesAgo: 130, offers: [{ price: 129900 }] }],
  },
  {
    key: "purifier",
    product: {
      name: "Breeze HEPA Air Purifier",
      shortName: "air purifier",
      brand: "Breeze",
      category: "purifier",
      identifiers: { retailerProductId: "1004-552-118" },
    },
    retailerId: "ridgeline",
    channel: "in_store",
    daysAgo: 6,
    unitPrice: 22999,
    orderNumber: "RS-5521-0098",
    checks: [{ minutesAgo: 70, offers: [{ price: 23999 }] }],
  },
  {
    key: "desk",
    product: {
      name: "Elevate Standing Desk",
      shortName: "standing desk",
      brand: "Elevate",
      category: "desk",
      identifiers: { sku: "LH-41250" },
    },
    retailerId: "larkhill",
    channel: "online",
    daysAgo: 12,
    unitPrice: 59900,
    orderNumber: "LH-100355",
    checks: [
      { daysAgo: 3, offers: [{ price: 51900, priceType: "sale" }] },
      { minutesAgo: 150, offers: [{ price: 51900, priceType: "sale" }] },
    ],
    claim: {
      amount: 8000,
      steps: [
        { state: "CLAIM_READY", daysAgo: 2 },
        { state: "CLAIM_SUBMITTED", daysAgo: 1 },
      ],
    },
  },
  {
    key: "robot",
    product: {
      name: "Orbit S7 Robot Vacuum",
      shortName: "robot vacuum",
      brand: "Orbit",
      category: "robot_vacuum",
      identifiers: { upc: "850011223344" },
    },
    retailerId: "crestmart",
    channel: "online",
    daysAgo: 21,
    unitPrice: 44999,
    orderNumber: "CM-2210-6634",
    checks: [
      { daysAgo: 16, offers: [{ price: 35999, priceType: "sale" }] },
      { daysAgo: 1, offers: [{ price: 44999 }] },
    ],
    claim: {
      amount: 9000,
      steps: [
        { state: "CLAIM_READY", daysAgo: 15 },
        { state: "CLAIM_SUBMITTED", daysAgo: 15 },
        { state: "CLAIM_APPROVED", daysAgo: 13 },
        { state: "RECOVERED", daysAgo: 11 },
      ],
    },
  },
  {
    key: "drill",
    product: {
      name: "Torque 20V Drill Kit",
      shortName: "drill",
      brand: "Torque",
      category: "drill",
      identifiers: { retailerProductId: "1002-311-470" },
    },
    retailerId: "ridgeline",
    channel: "in_store",
    daysAgo: 27,
    unitPrice: 17900,
    orderNumber: "RS-5409-0031",
    checks: [{ daysAgo: 24, offers: [{ price: 13900, priceType: "clearance" }] }],
    claim: {
      amount: 4000,
      steps: [
        { state: "CLAIM_READY", daysAgo: 23 },
        { state: "CLAIM_SUBMITTED", daysAgo: 23 },
        { state: "CLAIM_APPROVED", daysAgo: 23 },
        { state: "RECOVERED", daysAgo: 23 },
      ],
    },
  },
  {
    key: "thermostat",
    product: {
      name: "Ember Smart Thermostat",
      shortName: "thermostat",
      brand: "Ember",
      category: "thermostat",
      identifiers: { sku: "6499021" },
    },
    retailerId: "voltway",
    channel: "online",
    daysAgo: 23,
    unitPrice: 24999,
    orderNumber: "VW-47702-30",
    checks: [{ daysAgo: 1, offers: [{ price: 24999 }] }],
  },
  {
    key: "console",
    product: {
      name: "Nova Game Console",
      shortName: "game console",
      brand: "Nova",
      category: "console",
      identifiers: { asin: "B0NOVA2X1" },
    },
    retailerId: "parcelo",
    channel: "online",
    daysAgo: 12,
    unitPrice: 49999,
    orderNumber: "112-4810022-3109",
    checks: [{ daysAgo: 2, offers: [{ price: 44999, priceType: "sale" }] }],
  },
];

interface SeedActivity {
  key: string;
  kind: ActivityKind;
  /** Use the timestamp of this seed's latest check, or a day offset. */
  when: "latest_change" | { daysAgo: number };
  title: string;
  detail?: string;
  amount?: Cents;
}

const ACTIVITY: SeedActivity[] = [
  { key: "tv", kind: "opportunity_found", when: "latest_change", title: "We found $120 you can get back", detail: "Lumen 65″ OLED 4K TV · Voltway", amount: 12000 },
  { key: "monitor", kind: "opportunity_found", when: "latest_change", title: "We found $114 you can get back", detail: "Kestrel 27″ 4K Monitor · Parcelo", amount: 11400 },
  { key: "vacuum", kind: "price_drop_unverified", when: { daysAgo: 1 }, title: "Your vacuum dropped $50", detail: "Confirm it's the same product to claim it", amount: 5000 },
  { key: "headphones", kind: "opportunity_found", when: { daysAgo: 1 }, title: "We found $50 you can get back", detail: "Aria Max Wireless Headphones · Crestmart", amount: 5000 },
  { key: "desk", kind: "claim_submitted", when: { daysAgo: 1 }, title: "You sent your $80 claim to Larkhill", detail: "Elevate Standing Desk · usually answered within 3 days", amount: 8000 },
  { key: "espresso", kind: "price_drop_not_eligible", when: { daysAgo: 2 }, title: "A lower price on your espresso machine doesn't qualify", detail: "Larkhill doesn't adjust to clearance prices." },
  { key: "console", kind: "window_closed", when: { daysAgo: 5 }, title: "Stopped watching your game console", detail: "Parcelo's 7-day window closed" },
  { key: "robot", kind: "recovered", when: { daysAgo: 11 }, title: "$90 recovered", detail: "Orbit S7 Robot Vacuum · Crestmart", amount: 9000 },
  { key: "drill", kind: "recovered", when: { daysAgo: 23 }, title: "$40 recovered", detail: "Torque 20V Drill Kit · Ridgeline", amount: 4000 },
];

export function createSeedData(now: Date): DataState {
  const nowMs = now.getTime();
  /** A time on a past day, clamped so it is never in the future. */
  const atDaysAgo = (daysAgo: number, hour = 10, minute = 0) => {
    const d = addDays(now, -daysAgo);
    d.setHours(hour, minute, 0, 0);
    return new Date(Math.min(d.getTime(), nowMs - 5 * 60_000));
  };
  const atCheck = (c: CheckSpec) =>
    c.minutesAgo !== undefined ? new Date(nowMs - c.minutesAgo * 60_000) : atDaysAgo(c.daysAgo ?? 0, 9, 30);

  const products: Product[] = [];
  const purchases: Purchase[] = [];
  const items: PurchaseItem[] = [];
  const observations: PriceObservation[] = [];
  const claims: Claim[] = [];
  const latestChange = new Map<string, Date>();
  const itemIds = new Map<string, string>();

  for (const spec of SPECS) {
    const retailer = getRetailer(spec.retailerId);
    const product: Product = { ...spec.product, id: `prd_${spec.key}` };
    const purchasedOn = toISODate(addDays(now, -spec.daysAgo));
    const purchase: Purchase = {
      id: `pur_${spec.key}`,
      retailerId: spec.retailerId,
      orderNumber: spec.orderNumber,
      purchasedOn,
      channel: spec.channel,
      source: spec.source ?? "sample",
      addedAt: atDaysAgo(spec.daysAgo, 20).toISOString(),
    };
    const item: PurchaseItem = {
      id: `itm_${spec.key}`,
      purchaseId: purchase.id,
      productId: product.id,
      quantity: spec.quantity ?? 1,
      unitPrice: spec.unitPrice,
    };
    products.push(product);
    purchases.push(purchase);
    items.push(item);
    itemIds.set(spec.key, item.id);

    const url = listingUrl(retailer, product);
    const allChecks: CheckSpec[] = [{ daysAgo: spec.daysAgo, offers: [{ price: spec.unitPrice }] }, ...spec.checks];
    let prevSignature = "";
    allChecks.forEach((check, i) => {
      const at = i === 0 ? atDaysAgo(spec.daysAgo, 8) : atCheck(check);
      const signature = JSON.stringify(check.offers);
      if (signature !== prevSignature) latestChange.set(spec.key, at);
      prevSignature = signature;
      check.offers.forEach((offer, j) => {
        observations.push({
          id: `obs_${spec.key}_${i}_${j}`,
          checkId: `chk_${spec.key}_${i}`,
          productId: product.id,
          retailerId: retailer.id,
          price: offer.price,
          currency: "USD",
          observedAt: at.toISOString(),
          url,
          availability: offer.availability ?? "in_stock",
          condition: offer.condition ?? "new",
          priceType: offer.priceType ?? "regular",
          seller: offer.seller,
        });
      });
    });

    if (spec.claim) {
      const history = spec.claim.steps.map((s, i) => ({
        state: s.state,
        at: atDaysAgo(s.daysAgo, 11 + i, 15).toISOString(),
      }));
      const last = history[history.length - 1];
      claims.push({
        id: `clm_${spec.key}`,
        itemId: item.id,
        state: last.state,
        amount: spec.claim.amount,
        recoveredAmount: last.state === "RECOVERED" ? spec.claim.amount : undefined,
        createdAt: history[0].at,
        updatedAt: last.at,
        history,
      });
    }
  }

  const activity: ActivityEvent[] = ACTIVITY.map((a, i) => ({
    id: `act_seed_${i}`,
    kind: a.kind,
    at: (a.when === "latest_change" ? latestChange.get(a.key)! : atDaysAgo(a.when.daysAgo, 9, 45)).toISOString(),
    itemId: itemIds.get(a.key),
    title: a.title,
    detail: a.detail,
    amount: a.amount,
  })).sort((x, y) => (x.at < y.at ? 1 : -1));

  return { products, purchases, items, observations, claims, skips: {}, activity };
}

/** Sample receipts for the simulated receipt scan (no real OCR). */
export const SAMPLE_RECEIPTS = [
  {
    retailerId: "voltway",
    productName: "Halo Soundbar 5.1",
    shortName: "soundbar",
    category: "speaker" as const,
    identifierKey: "sku" as const,
    identifier: "6610452",
    price: "399.99",
    daysAgo: 1,
    orderNumber: "VW-48299-04",
    channel: "in_store" as const,
  },
  {
    retailerId: "crestmart",
    productName: "Pulse Buds Pro",
    shortName: "earbuds",
    category: "headphones" as const,
    identifierKey: "upc" as const,
    identifier: "810042170511",
    price: "179.99",
    daysAgo: 2,
    orderNumber: "CM-2311-0077",
    channel: "in_store" as const,
  },
  {
    retailerId: "larkhill",
    productName: "Arc Floor Lamp",
    shortName: "floor lamp",
    category: "other" as const,
    identifierKey: "sku" as const,
    identifier: "LH-50712",
    price: "229.00",
    daysAgo: 3,
    orderNumber: "LH-100511",
    channel: "online" as const,
  },
];
