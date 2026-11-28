import { uid } from "./ids";
import { isOpportunity } from "./evaluate";
import { formatMoney, formatMoneyShort } from "./money";
import type { ActivityEvent } from "./types";
import type { ItemView } from "./views";

/**
 * NOTIFY (PRD §16) — turn state changes into money-first messages.
 * Compares views before and after a price check or clock change.
 */
export function diffActivity(before: ItemView[], after: ItemView[], now: Date): ActivityEvent[] {
  const prev = new Map(before.map((v) => [v.item.id, v]));
  const events: ActivityEvent[] = [];
  let tick = 0;
  const push = (e: Omit<ActivityEvent, "id" | "at">) =>
    events.push({ ...e, id: uid("act"), at: new Date(now.getTime() + tick++).toISOString() });

  for (const a of after) {
    const b = prev.get(a.item.id);
    if (!b) continue;
    const bs = b.evaluation.state;
    const as = a.evaluation.state;
    const name = a.product.shortName;
    const store = a.retailer.shortName;
    const save = a.evaluation.potentialSavings;
    const prevSave = b.evaluation.potentialSavings;
    const base = { itemId: a.item.id };

    if (as === "ELIGIBLE" || as === "PRICE_DROP") {
      const wasOpp = bs === "ELIGIBLE" || bs === "PRICE_DROP";
      if (!wasOpp) {
        if (as === "ELIGIBLE") {
          push({
            ...base,
            kind: "opportunity_found",
            title: `We found ${formatMoneyShort(save)} you can get back`,
            detail: `${a.product.name} · ${store}`,
            amount: save,
          });
        } else {
          push({
            ...base,
            kind: "price_drop_unverified",
            title: `Your ${name} dropped ${formatMoneyShort(save)}`,
            detail: "Confirm it's the same product to claim it",
            amount: save,
          });
        }
      } else if (save > prevSave) {
        push({
          ...base,
          kind: "price_dropped",
          title: `Your ${name} dropped another ${formatMoneyShort(save - prevSave)}`,
          detail: `You could now get ${formatMoneyShort(save)} back`,
          amount: save,
        });
      } else if (save < prevSave) {
        push({
          ...base,
          kind: "price_recovered",
          title: `Your ${name} went up ${formatMoneyShort(prevSave - save)}`,
          detail: `You could still get ${formatMoneyShort(save)} back`,
          amount: save,
        });
      }
    } else if (as === "NOT_ELIGIBLE" && bs !== "NOT_ELIGIBLE") {
      push({
        ...base,
        kind: "price_drop_not_eligible",
        title: `A lower price on your ${name} doesn't qualify`,
        detail: a.evaluation.reason,
      });
    } else if (as === "MONITORING" && isOpportunity(bs)) {
      push({
        ...base,
        kind: "price_recovered",
        title: `The price drop on your ${name} ended`,
        detail: `Back to ${formatMoney(a.evaluation.displayPrice)}. We'll keep watching.`,
      });
    }

    // Window reminders only matter when there is money on the table.
    const actionable = isOpportunity(as) || as === "CLAIM_READY";
    const amount = as === "CLAIM_READY" ? a.claimAmount : save;
    if (actionable && b.evaluation.daysLeft > 1 && a.evaluation.daysLeft === 1) {
      push({
        ...base,
        kind: "window_closing",
        title: "Your price-adjustment window expires tomorrow",
        detail: `${formatMoneyShort(amount)} on your ${name} at ${store}`,
        amount,
      });
    } else if (actionable && b.evaluation.daysLeft > 0 && a.evaluation.daysLeft === 0) {
      push({
        ...base,
        kind: "window_closing",
        title: `Last day to claim ${formatMoneyShort(amount)}`,
        detail: `Your ${name} at ${store}`,
        amount,
      });
    }

    if (as === "EXPIRED" && bs !== "EXPIRED") {
      const hadMoney = isOpportunity(bs) || bs === "CLAIM_READY";
      push({
        ...base,
        kind: "window_closed",
        title: hadMoney ? `The window closed on your ${name}` : `Stopped watching your ${name}`,
        detail: hadMoney
          ? `The ${formatMoneyShort(bs === "CLAIM_READY" ? b.claimAmount : prevSave)} adjustment can no longer be claimed`
          : `${store}'s ${a.retailer.policy.windowDays}-day window closed`,
      });
    }
  }
  return events;
}
