"use client";

import { PlusIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { claimActions } from "@/components/app/claim-actions";
import { DemoClockBadge, DemoControls, demoActions } from "@/components/app/demo-controls";
import { NotificationBell } from "@/components/app/notification-bell";
import { ProductArt } from "@/components/app/product-art";
import { Ready } from "@/components/app/ready";
import { RetailerMark } from "@/components/app/retailer-mark";
import { StateBadge } from "@/components/app/state-badge";
import { SwipeDeck } from "@/components/app/swipe-deck";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDaysLeft } from "@/lib/domain/dates";
import { formatMoney, formatMoneyShort } from "@/lib/domain/money";
import type { ItemView } from "@/lib/domain/views";
import { useDeck, useSummary, useViews } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Tablet hybrid: the swipe deck beside a compact savings summary and lists. */
export function TabletHome() {
  return (
    <div className="@container mx-auto max-w-6xl p-5 md:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">For you</h1>
          <p className="text-sm text-muted-foreground">Swipe through price drops, or act from the list.</p>
        </div>
        <div className="flex items-center gap-2">
          <DemoClockBadge />
          <DemoControls compact />
          <NotificationBell />
        </div>
      </div>
      <Ready fallback={<Skeleton className="h-[640px] w-full" />}>
        <Hybrid />
      </Ready>
    </div>
  );
}

function Hybrid() {
  const deck = useDeck();
  const views = useViews();
  const s = useSummary();
  const potential = deck.reduce((sum, v) => sum + v.evaluation.potentialSavings, 0);
  const drops = views
    .filter((v) => v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP")
    .sort((a, b) => b.evaluation.potentialSavings - a.evaluation.potentialSavings);
  const claims = views.filter((v) => v.claim && ["CLAIM_READY", "CLAIM_SUBMITTED", "CLAIM_APPROVED", "CLAIM_DENIED"].includes(v.evaluation.state));
  const watching = views
    .filter((v) => v.evaluation.state === "MONITORING" || v.evaluation.state === "NOT_ELIGIBLE")
    .sort((a, b) => a.evaluation.daysLeft - b.evaluation.daysLeft);

  return (
    <div className="grid gap-6 @3xl:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]">
      <section className="flex flex-col rounded-3xl bg-card p-5 shadow-card @3xl:sticky @3xl:top-6 @3xl:self-start">
        <div className="pb-4 text-center">
          <p className="text-[13px] font-medium text-muted-foreground">Potential savings</p>
          <p className="tabular text-4xl font-bold tracking-tight text-primary-strong">{formatMoney(potential)}</p>
          <p className="text-[13px] text-muted-foreground">
            {deck.length} price {deck.length === 1 ? "drop" : "drops"} to review
          </p>
        </div>
        {deck.length > 0 ? (
          <SwipeDeck items={deck} className="h-[560px]" />
        ) : (
          <div className="grid h-[560px] place-items-center rounded-[1.75rem] border border-dashed border-border text-center">
            <div className="px-8">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary-soft text-primary-strong">
                <ShieldCheckIcon className="size-8" />
              </span>
              <p className="mt-4 text-lg font-bold">You&apos;re all caught up</p>
              <p className="mt-1 text-sm text-muted-foreground">We&apos;ll surface the next price drop here.</p>
              <div className="mt-5 flex flex-col gap-2">
                <Button onClick={demoActions.priceCheck}>
                  <RefreshCwIcon /> Run a price check
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/add">
                    <PlusIcon /> Add a purchase
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <MiniStat label="Recovered" value={formatMoney(s.recovered)} href="/claims" tone="money" />
          <MiniStat label="In claims" value={formatMoney(s.inFlight)} href="/claims" />
          <MiniStat label="Watching" value={String(s.watchingCount)} href="/purchases?filter=watching" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All price drops</CardTitle>
            <span className="tabular text-sm font-semibold text-primary-strong">{formatMoney(s.potential)}</span>
          </CardHeader>
          {drops.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">No price drops right now.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {drops.map((v) => (
                <ListRow key={v.item.id} view={v}>
                  <Button size="sm" variant={v.evaluation.state === "PRICE_DROP" ? "outline" : "default"} onClick={() => claimActions.claim(v)}>
                    {v.evaluation.state === "PRICE_DROP" ? "Check match" : `Get ${formatMoneyShort(v.evaluation.potentialSavings)}`}
                  </Button>
                </ListRow>
              ))}
            </ul>
          )}
        </Card>

        {claims.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Claims in progress</CardTitle>
              <Link href="/claims" className="text-sm font-medium text-primary-strong">
                View all
              </Link>
            </CardHeader>
            <ul className="divide-y divide-border border-t border-border">
              {claims.map((v) => (
                <ListRow key={v.item.id} view={v} caption={<StateBadge state={v.evaluation.state} />}>
                  <Button size="sm" variant="outline" onClick={() => claimActions.open(v.item.id)}>
                    {formatMoney(v.claimAmount)}
                  </Button>
                </ListRow>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Watching</CardTitle>
            <Link href="/purchases?filter=watching" className="text-sm font-medium text-primary-strong">
              View all
            </Link>
          </CardHeader>
          <ul className="divide-y divide-border border-t border-border">
            {watching.slice(0, 5).map((v) => (
              <ListRow
                key={v.item.id}
                view={v}
                caption={
                  <span className={cn("text-xs", v.evaluation.daysLeft <= 3 ? "text-danger" : "text-muted-foreground")}>
                    {formatDaysLeft(v.evaluation.daysLeft)}
                  </span>
                }
              >
                <span className="tabular text-sm font-semibold">{formatMoney(v.evaluation.displayPrice)}</span>
              </ListRow>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}

function MiniStat({ label, value, href, tone }: { label: string; value: string; href: string; tone?: "money" }) {
  return (
    <Link href={href} className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("tabular mt-0.5 text-xl font-bold tracking-tight", tone === "money" && "text-primary-strong")}>{value}</p>
    </Link>
  );
}

function ListRow({ view, caption, children }: { view: ItemView; caption?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className={cn("flex items-center gap-3 px-5 py-3", view.hiddenBySkip && "opacity-60")}>
      <ProductArt category={view.product.category} className="size-12 shrink-0" rounded="rounded-xl" />
      <div className="min-w-0 flex-1">
        <Link href={`/purchases/${view.item.id}`} className="block truncate text-sm font-semibold">
          {view.product.name}
        </Link>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          <RetailerMark retailer={view.retailer} className="size-4 rounded text-[9px]" />
          {caption ?? (
            <span>
              {formatMoney(view.evaluation.paidUnit)} → {formatMoney(view.evaluation.displayPrice)}
              {view.hiddenBySkip ? " · skipped" : ""}
            </span>
          )}
        </div>
      </div>
      {children}
    </li>
  );
}
