import type { Retailer } from "@/lib/domain/types";

/**
 * Fictional retailers with fictional price-adjustment policies.
 *
 * Policies are plain data (PRD §11): the eligibility engine reads them and
 * never hard-codes a retailer rule. In production these would live in the
 * database and be reviewed on a schedule (`lastReviewed`).
 */
export const RETAILERS: Retailer[] = [
  {
    id: "voltway",
    name: "Voltway Electronics",
    shortName: "Voltway",
    initials: "V",
    color: "#2563eb",
    website: "voltway.example",
    policy: {
      id: "voltway-price-adjustment",
      retailerId: "voltway",
      name: "Voltway Price Adjustment",
      windowDays: 14,
      eligibleChannels: ["online", "in_store"],
      qualifyingPriceTypes: ["regular", "sale"],
      qualifyingConditions: ["new"],
      excludedCategories: [],
      exclusions: [
        "Clearance and open-box prices",
        "Marketplace sellers on voltway.example",
        "Limited-quantity doorbuster deals",
      ],
      requiredDocumentation: ["Order number or receipt", "Link to the current listing"],
      claimMethod: {
        type: "online_chat",
        label: "Start a chat and choose “Price adjustment”",
        destination: "voltway.example/help/chat",
      },
      verification: "Refunded to your original payment method in 3–5 business days.",
      lastReviewed: "2026-10-01",
    },
  },
  {
    id: "crestmart",
    name: "Crestmart",
    shortName: "Crestmart",
    initials: "C",
    color: "#dc2626",
    website: "crestmart.example",
    policy: {
      id: "crestmart-price-match",
      retailerId: "crestmart",
      name: "Crestmart Price Adjustment",
      windowDays: 14,
      eligibleChannels: ["online", "in_store"],
      qualifyingPriceTypes: ["regular", "sale"],
      qualifyingConditions: ["new"],
      excludedCategories: [],
      exclusions: [
        "Crestmart Circle member-only prices",
        "Clearance prices",
        "Items sold by third-party sellers",
        "Coupons and gift-with-purchase offers",
      ],
      requiredDocumentation: ["Receipt or order number"],
      claimMethod: {
        type: "online_form",
        label: "Fill in the price adjustment form",
        destination: "crestmart.example/price-adjustment",
      },
      verification: "Refunded to your original payment method in 1–2 business days.",
      lastReviewed: "2026-09-15",
    },
  },
  {
    id: "parcelo",
    name: "Parcelo",
    shortName: "Parcelo",
    initials: "P",
    color: "#d97706",
    website: "parcelo.example",
    policy: {
      id: "parcelo-price-change",
      retailerId: "parcelo",
      name: "Parcelo Price Change Refund",
      windowDays: 7,
      eligibleChannels: ["online"],
      qualifyingPriceTypes: ["regular", "sale"],
      qualifyingConditions: ["new"],
      excludedCategories: [],
      exclusions: [
        "Items sold by marketplace sellers",
        "Lightning deals and clipped coupons",
        "Used, renewed and open-box items",
      ],
      requiredDocumentation: ["Order number"],
      claimMethod: {
        type: "email",
        label: "Email support with the subject “Price change request”",
        destination: "support@parcelo.example",
      },
      verification: "Credited to your original payment method in 5–7 business days.",
      lastReviewed: "2026-10-20",
    },
  },
  {
    id: "larkhill",
    name: "Larkhill Home",
    shortName: "Larkhill",
    initials: "L",
    color: "#0f766e",
    website: "larkhill.example",
    policy: {
      id: "larkhill-price-protection",
      retailerId: "larkhill",
      name: "Larkhill Price Protection",
      windowDays: 30,
      eligibleChannels: ["online", "in_store"],
      qualifyingPriceTypes: ["regular", "sale"],
      qualifyingConditions: ["new"],
      excludedCategories: [],
      exclusions: ["Clearance and final-sale items", "Floor models", "Custom-order furniture"],
      requiredDocumentation: ["Order number", "Link or screenshot of the lower price"],
      claimMethod: {
        type: "email",
        label: "Email customer care with your order number",
        destination: "care@larkhill.example",
      },
      verification: "Refunded to your original payment method within 7 business days.",
      lastReviewed: "2026-08-30",
    },
  },
  {
    id: "ridgeline",
    name: "Ridgeline Supply",
    shortName: "Ridgeline",
    initials: "R",
    color: "#ea580c",
    website: "ridgeline.example",
    policy: {
      id: "ridgeline-low-price",
      retailerId: "ridgeline",
      name: "Ridgeline Low Price Promise",
      windowDays: 30,
      eligibleChannels: ["in_store", "online"],
      qualifyingPriceTypes: ["regular", "sale", "clearance"],
      qualifyingConditions: ["new"],
      excludedCategories: [],
      exclusions: [
        "Marketplace sellers",
        "Competitor prices (Ridgeline only adjusts to its own prices)",
      ],
      requiredDocumentation: ["Original receipt"],
      claimMethod: {
        type: "in_store",
        label: "Bring your receipt to any service desk",
        destination: "Any Ridgeline service desk",
      },
      verification: "Refunded at the service desk on the spot.",
      lastReviewed: "2026-10-05",
    },
  },
];

const byId = new Map(RETAILERS.map((r) => [r.id, r]));

export function getRetailer(id: string): Retailer {
  const retailer = byId.get(id);
  if (!retailer) throw new Error(`Unknown retailer: ${id}`);
  return retailer;
}
