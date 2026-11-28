import { formatDaysLeft } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import type { OpportunityState } from "@/lib/domain/types";
import type { ItemView } from "@/lib/domain/views";

export type PurchaseFilter = "all" | "drops" | "watching" | "claims" | "expired";

export const FILTERS: { value: PurchaseFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "drops", label: "Price drops" },
  { value: "watching", label: "Watching" },
  { value: "claims", label: "Claims" },
  { value: "expired", label: "Expired" },
];

export function parseFilter(value: string | null): PurchaseFilter {
  return FILTERS.some((f) => f.value === value) ? (value as PurchaseFilter) : "all";
}

const GROUP: Record<OpportunityState, Exclude<PurchaseFilter, "all">> = {
  ELIGIBLE: "drops",
  PRICE_DROP: "drops",
  MONITORING: "watching",
  NOT_ELIGIBLE: "watching",
  CLAIM_READY: "claims",
  CLAIM_SUBMITTED: "claims",
  CLAIM_APPROVED: "claims",
  CLAIM_DENIED: "claims",
  RECOVERED: "claims",
  EXPIRED: "expired",
};

const ORDER: Record<OpportunityState, number> = {
  ELIGIBLE: 0,
  PRICE_DROP: 1,
  CLAIM_READY: 2,
  CLAIM_APPROVED: 3,
  CLAIM_SUBMITTED: 4,
  CLAIM_DENIED: 5,
  NOT_ELIGIBLE: 6,
  MONITORING: 7,
  RECOVERED: 8,
  EXPIRED: 9,
};

export function groupOf(state: OpportunityState) {
  return GROUP[state];
}

export function filterViews(views: ItemView[], filter: PurchaseFilter): ItemView[] {
  return views
    .filter((v) => filter === "all" || GROUP[v.evaluation.state] === filter)
    .sort((a, b) => {
      const o = ORDER[a.evaluation.state] - ORDER[b.evaluation.state];
      if (o !== 0) return o;
      if (GROUP[a.evaluation.state] === "watching") return a.evaluation.daysLeft - b.evaluation.daysLeft;
      return a.purchase.purchasedOn < b.purchase.purchasedOn ? 1 : -1;
    });
}

export function countByFilter(views: ItemView[]): Record<PurchaseFilter, number> {
  const counts: Record<PurchaseFilter, number> = { all: views.length, drops: 0, watching: 0, claims: 0, expired: 0 };
  for (const v of views) counts[GROUP[v.evaluation.state]] += 1;
  return counts;
}

/** Short money-first summary for list rows. */
export function rowSummary(v: ItemView): { value: string; caption: string; tone: "money" | "neutral" | "muted" | "warning" | "danger" } {
  const e = v.evaluation;
  switch (e.state) {
    case "ELIGIBLE":
      return { value: `+${formatMoney(e.potentialSavings)}`, caption: "could get back", tone: "money" };
    case "PRICE_DROP":
      return { value: `+${formatMoney(e.potentialSavings)}`, caption: "check match", tone: "warning" };
    case "CLAIM_READY":
      return { value: formatMoney(v.claimAmount), caption: "ready to send", tone: "money" };
    case "CLAIM_SUBMITTED":
      return { value: formatMoney(v.claimAmount), caption: "claim sent", tone: "neutral" };
    case "CLAIM_APPROVED":
      return { value: formatMoney(v.claimAmount), caption: "approved", tone: "money" };
    case "CLAIM_DENIED":
      return { value: formatMoney(v.claimAmount), caption: "declined", tone: "danger" };
    case "RECOVERED":
      return { value: formatMoney(v.claimAmount), caption: "recovered", tone: "money" };
    case "NOT_ELIGIBLE":
      return { value: formatMoney(e.displayPrice), caption: "lower price doesn't qualify", tone: "muted" };
    case "MONITORING":
      return { value: formatMoney(e.displayPrice), caption: formatDaysLeft(e.daysLeft).toLowerCase(), tone: "neutral" };
    case "EXPIRED":
      return { value: formatMoney(e.paidUnit), caption: "window closed", tone: "muted" };
  }
}
