"use client";

import { CheckIcon, InfoIcon, ShieldCheckIcon, XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatTime } from "@/lib/domain/dates";
import { CHANNEL_LABEL, CONDITION_LABEL, PRICE_TYPE_LABEL, primaryIdentifier } from "@/lib/domain/labels";
import { formatMoney } from "@/lib/domain/money";
import type { PriceObservation } from "@/lib/domain/types";
import type { ItemView } from "@/lib/domain/views";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** "Why you qualify" — every policy check for the offer we're looking at. */
export function EligibilityChecklist({ view }: { view: ItemView }) {
  const { evaluation: e } = view;
  if (e.checks.length === 0) return null;
  const title =
    e.state === "ELIGIBLE" || e.state === "CLAIM_READY"
      ? "Why you qualify"
      : e.state === "NOT_ELIGIBLE"
        ? "Why this price doesn't qualify"
        : e.state === "PRICE_DROP"
          ? "One thing to confirm"
          : "What we check";
  const checks = e.state === "MONITORING" ? e.checks.filter((c) => c.id !== "lower_price") : e.checks;

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="space-y-2.5">
        {checks.map((c) => (
          <li key={c.id} className="flex items-start gap-2.5">
            <span
              className={cn(
                "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                c.passed ? "bg-primary-soft text-primary-strong" : c.id === "match" ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger",
              )}
            >
              {c.passed ? <CheckIcon className="size-3" strokeWidth={3} /> : <XIcon className="size-3" strokeWidth={3} />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{c.label}</p>
              <p className="text-xs text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {e.nonQualifyingLower && (e.state === "ELIGIBLE" || e.state === "PRICE_DROP" || e.state === "CLAIM_READY") && (
        <p className="mt-3 flex gap-2 rounded-lg bg-muted p-2.5 text-xs text-muted-foreground">
          <InfoIcon className="mt-px size-3.5 shrink-0" />
          We also saw {formatMoney(e.nonQualifyingLower.price)} {offerLabel(e.nonQualifyingLower)}, which doesn&apos;t qualify,
          so we used the lowest qualifying price.
        </p>
      )}
    </section>
  );
}

function offerLabel(o: PriceObservation): string {
  if (o.seller) return `from ${o.seller}`;
  if (o.priceType === "member") return "for members only";
  if (o.condition !== "new") return `for ${CONDITION_LABEL[o.condition]}`;
  return `as a ${PRICE_TYPE_LABEL[o.priceType]} price`;
}

function OfferTag({ o }: { o: PriceObservation }) {
  if (o.seller || o.priceType === "marketplace") return <Badge variant="outline">Marketplace</Badge>;
  if (o.condition !== "new") return <Badge variant="outline">{CONDITION_LABEL[o.condition]}</Badge>;
  if (o.priceType === "regular") return <Badge variant="neutral">Regular</Badge>;
  if (o.priceType === "sale") return <Badge variant="success">Sale</Badge>;
  return <Badge variant="outline">{PRICE_TYPE_LABEL[o.priceType]}</Badge>;
}

/** Price changes since purchase (newest first), collapsing unchanged checks. */
export function PriceHistory({ view }: { view: ItemView }) {
  const observations = useAppStore((s) => s.observations);
  const { product, retailer, purchase, evaluation: e } = view;

  const mine = observations.filter(
    (o) => o.productId === product.id && o.retailerId === retailer.id && o.observedAt.slice(0, 10) >= purchase.purchasedOn.slice(0, 10),
  );
  const checks = new Map<string, PriceObservation[]>();
  for (const o of mine) {
    const list = checks.get(o.checkId);
    if (list) list.push(o);
    else checks.set(o.checkId, [o]);
  }
  const ordered = [...checks.values()]
    .map((list) => list.sort((a, b) => a.price - b.price))
    .sort((a, b) => (a[0].observedAt < b[0].observedAt ? -1 : 1));

  const changes: PriceObservation[][] = [];
  // The price on purchase day is the "You paid" row; start from there.
  let prev = `${e.paidUnit}:regular:new:`;
  for (const list of ordered) {
    const sig = list.map((o) => `${o.price}:${o.priceType}:${o.condition}:${o.seller ?? ""}`).join("|");
    if (sig !== prev) changes.push(list);
    prev = sig;
  }
  const rows = changes.reverse().slice(0, 6);

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Price history</h3>
        {e.lastCheckedAt && (
          <span className="text-[11px] text-muted-foreground">
            Checked {formatDate(e.lastCheckedAt)}, {formatTime(e.lastCheckedAt)}
          </span>
        )}
      </div>
      <ol className="divide-y divide-border rounded-xl border border-border">
        {rows.length === 0 && (
          <li className="px-3 py-2.5 text-xs text-muted-foreground">No price changes since you bought it.</li>
        )}
        {rows.map((list, i) => (
          <li key={list[0].checkId} className="flex gap-3 px-3 py-2.5">
            <div className="w-20 shrink-0 pt-0.5 text-xs text-muted-foreground">
              {formatDate(list[0].observedAt)}
              {i === 0 && <span className="block text-[10px] font-semibold text-foreground">Latest</span>}
            </div>
            <ul className="min-w-0 flex-1 space-y-1">
              {list.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <OfferTag o={o} />
                    {o.seller && <span className="truncate text-xs text-muted-foreground">{o.seller}</span>}
                  </span>
                  <span
                    className={cn(
                      "tabular text-sm font-semibold",
                      o.price < e.paidUnit && !o.seller && o.priceType !== "member" && o.condition === "new" && retailer.policy.qualifyingPriceTypes.includes(o.priceType)
                        ? "text-primary-strong"
                        : o.price < e.paidUnit
                          ? "text-muted-foreground"
                          : "",
                    )}
                  >
                    {formatMoney(o.price)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
        <li className="flex gap-3 bg-subtle px-3 py-2.5 rounded-b-xl">
          <div className="w-20 shrink-0 text-xs text-muted-foreground">{formatDate(purchase.purchasedOn)}</div>
          <div className="flex flex-1 items-center justify-between">
            <span className="text-xs font-medium">You paid</span>
            <span className="tabular text-sm font-semibold">{formatMoney(e.paidUnit)}</span>
          </div>
        </li>
      </ol>
    </section>
  );
}

/** The retailer's rules, rendered from policy data. */
export function PolicyCard({ view, className }: { view: ItemView; className?: string }) {
  const { retailer } = view;
  const p = retailer.policy;
  const qualifying = p.qualifyingPriceTypes.map((t) => PRICE_TYPE_LABEL[t]).join(", ");
  const rows: [string, string][] = [
    ["Window", `${p.windowDays} days from purchase`],
    ["Purchases", p.eligibleChannels.map((c) => CHANNEL_LABEL[c]).join(" or ")],
    ["Prices that qualify", `${qualifying.charAt(0).toUpperCase()}${qualifying.slice(1)}, from ${retailer.shortName}, new condition`],
    ["How to claim", p.claimMethod.label],
    ["Refund", p.verification],
  ];
  return (
    <section className={className}>
      <div className="mb-2 flex items-center gap-2">
        <ShieldCheckIcon className="size-4 text-primary" />
        <h3 className="text-sm font-semibold">{p.name}</h3>
      </div>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-muted-foreground">Doesn&apos;t cover</dt>
          <dd>
            <ul className="list-disc space-y-0.5 pl-4">
              {p.exclusions.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Fictional demo policy · reviewed {formatDate(p.lastReviewed, { year: true })}
      </p>
    </section>
  );
}

/** What we keep about this purchase (PRD §17, data minimization). */
export function StoredData({ view }: { view: ItemView }) {
  const { product, purchase, retailer, item } = view;
  const id = primaryIdentifier(product.identifiers);
  const rows: [string, string][] = [
    ["Store", retailer.name],
    ["Product", product.name],
    ...(id ? [[id.label, id.value] as [string, string]] : []),
    ["Purchased", `${formatDate(purchase.purchasedOn, { year: true })}, ${CHANNEL_LABEL[purchase.channel]}`],
    ["Price", `${formatMoney(item.unitPrice)}${item.quantity > 1 ? ` × ${item.quantity}` : ""}`],
    ...(purchase.orderNumber ? [["Order", purchase.orderNumber] as [string, string]] : []),
  ];
  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold">What we keep</h3>
      <p className="mb-2 text-xs text-muted-foreground">
        Only what&apos;s needed to watch the price, saved in this browser. No payment details, no receipt image.
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="tabular truncate text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
