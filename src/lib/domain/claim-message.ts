import { formatDate } from "./dates";
import { primaryIdentifier } from "./labels";
import { formatMoney } from "./money";
import type { ItemView } from "./views";

/** PRD §15 Level 3 — prepare everything the user needs to send. */
export interface PreparedClaim {
  subject: string;
  message: string;
  facts: { label: string; value: string }[];
}

export function prepareClaim(view: ItemView): PreparedClaim {
  const { product, purchase, retailer, evaluation: e } = view;
  const offer = e.bestQualifying;
  const id = primaryIdentifier(product.identifiers);
  const amount = view.claimAmount || e.potentialSavings;
  const now = offer ? formatMoney(offer.price) : formatMoney(e.displayPrice);
  const qty = e.quantity > 1 ? ` (quantity ${e.quantity})` : "";
  const order = purchase.orderNumber ? ` (order ${purchase.orderNumber})` : "";
  const productRef = id ? `${product.name}, ${id.label} ${id.value}` : product.name;

  const message = [
    `Hi ${retailer.shortName} team,`,
    "",
    `I bought the ${productRef}${qty} on ${formatDate(purchase.purchasedOn, { year: true })} for ${formatMoney(e.paidUnit)}${order}.`,
    `It's now listed at ${now}${offer ? ` on ${offer.url.replace(/^https?:\/\//, "")}` : ""}.`,
    "",
    `Under your ${retailer.policy.name} policy (${retailer.policy.windowDays} days from purchase), I'd like to request a refund of the ${formatMoney(amount)} difference.`,
    "",
    "Thank you!",
  ].join("\n");

  const facts = [
    { label: "Product", value: product.name },
    ...(id ? [{ label: id.label, value: id.value }] : []),
    ...(purchase.orderNumber ? [{ label: "Order number", value: purchase.orderNumber }] : []),
    { label: "Purchased", value: formatDate(purchase.purchasedOn, { year: true }) },
    { label: "You paid", value: formatMoney(e.paidUnit) },
    { label: "Current price", value: now },
    { label: "Potential refund", value: formatMoney(amount) },
  ];

  return {
    subject: `Price adjustment request${purchase.orderNumber ? ` – order ${purchase.orderNumber}` : ""}`,
    message,
    facts,
  };
}
