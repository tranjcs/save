"use client";

import { ArrowRightIcon, CalendarXIcon, EyeIcon, EyeOffIcon, MoreHorizontalIcon, PiggyBankIcon, TrendingDownIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { claimActions } from "@/components/app/claim-actions";
import { ClaimProgress } from "@/components/app/claim-progress";
import { ProductArt } from "@/components/app/product-art";
import { Ready } from "@/components/app/ready";
import { RetailerMark } from "@/components/app/retailer-mark";
import { StateBadge } from "@/components/app/state-badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDaysLeft } from "@/lib/domain/dates";
import { formatMoney, formatMoneyShort } from "@/lib/domain/money";
import type { ItemView } from "@/lib/domain/views";
import { useAppStore, useNow, useSummary, useViews } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PageHeader } from "../shells/desktop-shell";

export function DesktopOverview() {
  return (
    <div className="@container mx-auto max-w-6xl space-y-6 p-6 lg:p-8">
      <Ready fallback={<OverviewSkeleton />}>
        <Overview />
      </Ready>
    </div>
  );
}

function greeting(now: Date) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Overview() {
  const now = useNow();
  const views = useViews();
  const s = useSummary();
  const [showSkipped, setShowSkipped] = useState(false);

  const drops = views
    .filter((v) => v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP")
    .sort((a, b) => b.evaluation.potentialSavings - a.evaluation.potentialSavings);
  const skipped = drops.filter((v) => v.hiddenBySkip);
  const visibleDrops = showSkipped ? drops : drops.filter((v) => !v.hiddenBySkip);
  const claims = views
    .filter((v) => v.claim && ["CLAIM_READY", "CLAIM_SUBMITTED", "CLAIM_APPROVED", "CLAIM_DENIED"].includes(v.evaluation.state))
    .sort((a, b) => (a.claim!.updatedAt < b.claim!.updatedAt ? 1 : -1));
  const watching = views
    .filter((v) => v.evaluation.state === "MONITORING" || v.evaluation.state === "NOT_ELIGIBLE")
    .sort((a, b) => a.evaluation.daysLeft - b.evaluation.daysLeft);

  return (
    <>
      <PageHeader title={`${greeting(now)} 👋`} subtitle="We're watching your purchases so you don't overpay." />

      <div className="grid grid-cols-2 gap-4 @4xl:grid-cols-4">
        <StatTile
          href="/claims"
          label="Total recovered"
          value={formatMoney(s.recovered)}
          caption={`Across ${s.recoveredCount} ${s.recoveredCount === 1 ? "claim" : "claims"}`}
          icon={PiggyBankIcon}
          tone="primary"
          emphasize
        />
        <StatTile
          href="/purchases?filter=drops"
          label="Price drops"
          value={String(s.opportunityCount)}
          caption={s.potential > 0 ? `${formatMoney(s.potential)} potential` : "Nothing to act on"}
          icon={TrendingDownIcon}
          tone="danger"
        />
        <StatTile
          href="/purchases?filter=watching"
          label="Watching"
          value={String(s.watchingCount)}
          caption="Within their windows"
          icon={EyeIcon}
          tone="warning"
        />
        <StatTile
          href="/purchases?filter=expired"
          label="Expired"
          value={String(s.expiredCount)}
          caption="No longer eligible"
          icon={CalendarXIcon}
          tone="neutral"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Price drops</CardTitle>
          <Link href="/purchases?filter=drops" className="text-sm font-medium text-primary-strong hover:underline">
            View all
          </Link>
        </CardHeader>
        {visibleDrops.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-muted-foreground">
            No price drops right now. We&apos;re checking {s.watchingCount} purchases for you.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-subtle text-left text-xs text-muted-foreground">
                  <th className="py-2.5 pr-3 pl-5 font-medium">Item</th>
                  <th className="px-3 py-2.5 text-right font-medium">You paid</th>
                  <th className="px-3 py-2.5 text-right font-medium">Current price</th>
                  <th className="px-3 py-2.5 text-right font-medium">You could get back</th>
                  <th className="hidden px-3 py-2.5 font-medium @4xl:table-cell">Window</th>
                  <th className="py-2.5 pr-5 pl-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleDrops.map((v) => (
                  <DropRow key={v.item.id} view={v} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {skipped.length > 0 && (
          <div className="border-t border-border px-5 py-2.5">
            <button
              type="button"
              onClick={() => setShowSkipped((x) => !x)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {showSkipped ? "Hide skipped" : `Show ${skipped.length} skipped`}
            </button>
          </div>
        )}
      </Card>

      {claims.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Claims in progress</CardTitle>
            <Link href="/claims" className="text-sm font-medium text-primary-strong hover:underline">
              View all
            </Link>
          </CardHeader>
          <ul className="divide-y divide-border border-t border-border">
            {claims.map((v) => (
              <li key={v.item.id} className="grid items-center gap-4 px-5 py-3 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                <ItemCell view={v} />
                <div className="hidden @3xl:block">
                  <ClaimProgress claim={v.claim!} compact />
                </div>
                <div className="flex items-center justify-end gap-3">
                  <span className="tabular font-semibold">{formatMoney(v.claimAmount)}</span>
                  <Button size="sm" variant="outline" onClick={() => claimActions.open(v.item.id)}>
                    {v.evaluation.state === "CLAIM_READY" ? "Send claim" : "Update"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Watching</CardTitle>
          <Link href="/purchases?filter=watching" className="text-sm font-medium text-primary-strong hover:underline">
            View all
          </Link>
        </CardHeader>
        {watching.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-muted-foreground">Nothing being watched. Add a purchase to start.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-subtle text-left text-xs text-muted-foreground">
                  <th className="py-2.5 pr-3 pl-5 font-medium">Item</th>
                  <th className="hidden px-3 py-2.5 font-medium @3xl:table-cell">Purchased</th>
                  <th className="px-3 py-2.5 text-right font-medium">Price</th>
                  <th className="px-3 py-2.5 font-medium">Window closes in</th>
                  <th className="py-2.5 pr-5 pl-3 text-right font-medium">Store</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {watching.slice(0, 6).map((v) => (
                  <WatchRow key={v.item.id} view={v} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function StatTile({
  href,
  label,
  value,
  caption,
  icon: Icon,
  tone,
  emphasize,
}: {
  href: string;
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: "primary" | "danger" | "warning" | "neutral";
  emphasize?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-card transition-shadow hover:shadow-float"
    >
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn("tabular mt-1 text-[28px] leading-tight font-bold tracking-tight", emphasize && "text-primary-strong")}>{value}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{caption}</p>
      </div>
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full",
          tone === "primary" && "bg-primary-soft text-primary-strong",
          tone === "danger" && "bg-danger-soft text-danger",
          tone === "warning" && "bg-warning-soft text-warning",
          tone === "neutral" && "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
    </Link>
  );
}

export function ItemCell({ view, sub }: { view: ItemView; sub?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ProductArt category={view.product.category} className="size-12 shrink-0" rounded="rounded-lg" />
      <div className="min-w-0">
        <Link href={`/purchases/${view.item.id}`} className="block truncate font-semibold hover:underline">
          {view.product.name}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {sub ??
            `Purchased ${formatDate(view.purchase.purchasedOn)}${view.purchase.orderNumber ? ` · Order ${view.purchase.orderNumber}` : ""}`}
        </p>
      </div>
    </div>
  );
}

function DropRow({ view }: { view: ItemView }) {
  const router = useRouter();
  const e = view.evaluation;
  const unverified = e.state === "PRICE_DROP";
  return (
    <tr
      className={cn("cursor-pointer transition-colors hover:bg-subtle", view.hiddenBySkip && "opacity-60")}
      onClick={(ev) => {
        if ((ev.target as HTMLElement).closest("a,button,[role=menu]")) return;
        router.push(`/purchases/${view.item.id}`);
      }}
    >
      <td className="py-3 pr-3 pl-5">
        <div className="flex items-center gap-3">
          <ProductArt category={view.product.category} className="size-12 shrink-0" rounded="rounded-lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {unverified ? (
                <StateBadge state="PRICE_DROP" />
              ) : (
                <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary-strong uppercase">
                  Save {formatMoneyShort(e.potentialSavings)}
                </span>
              )}
              {view.hiddenBySkip && <span className="text-[10px] font-semibold text-muted-foreground uppercase">Skipped</span>}
            </div>
            <Link href={`/purchases/${view.item.id}`} className="mt-0.5 block truncate font-semibold hover:underline">
              {view.product.name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {view.retailer.shortName} · Purchased {formatDate(view.purchase.purchasedOn)}
            </p>
          </div>
        </div>
      </td>
      <td className="tabular px-3 py-3 text-right font-medium">{formatMoney(e.paidUnit)}</td>
      <td className="px-3 py-3 text-right">
        <span className="tabular inline-flex items-center gap-1.5 font-medium">
          <ArrowRightIcon className="size-3.5 text-muted-foreground" />
          <span className="text-primary-strong">{formatMoney(e.displayPrice)}</span>
        </span>
      </td>
      <td className="px-3 py-3 text-right">
        <span className="tabular inline-block rounded-lg bg-primary-soft px-2.5 py-1 font-bold text-primary-strong">
          {formatMoney(e.potentialSavings)}
        </span>
      </td>
      <td className={cn("hidden px-3 py-3 text-xs @4xl:table-cell", e.daysLeft <= 2 ? "font-semibold text-danger" : "text-muted-foreground")}>
        {formatDaysLeft(e.daysLeft)}
      </td>
      <td className="py-3 pr-5 pl-3">
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant={unverified ? "outline" : "default"} onClick={() => claimActions.claim(view)}>
            {unverified ? "Check match" : `Get ${formatMoneyShort(e.potentialSavings)} back`}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label="More">
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => router.push(`/purchases/${view.item.id}`)}>
                <EyeIcon /> View details
              </DropdownMenuItem>
              {view.hiddenBySkip ? (
                <DropdownMenuItem onSelect={() => useAppStore.getState().undoSkip(view.item.id)}>
                  <EyeIcon /> Unskip
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => claimActions.skip(view)}>
                  <EyeOffIcon /> Skip
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </tr>
  );
}

function WatchRow({ view }: { view: ItemView }) {
  const router = useRouter();
  const e = view.evaluation;
  return (
    <tr
      className="cursor-pointer transition-colors hover:bg-subtle"
      onClick={(ev) => {
        if ((ev.target as HTMLElement).closest("a,button")) return;
        router.push(`/purchases/${view.item.id}`);
      }}
    >
      <td className="py-3 pr-3 pl-5">
        <ItemCell
          view={view}
          sub={e.state === "NOT_ELIGIBLE" ? "Lower price seen, doesn't qualify" : view.product.variant ?? view.retailer.name}
        />
      </td>
      <td className="hidden px-3 py-3 text-muted-foreground @3xl:table-cell">{formatDate(view.purchase.purchasedOn, { year: true })}</td>
      <td className="tabular px-3 py-3 text-right font-medium">{formatMoney(e.displayPrice)}</td>
      <td className="px-3 py-3">
        <span
          className={cn(
            "font-medium",
            e.daysLeft <= 3 ? "text-danger" : e.daysLeft <= 7 ? "text-warning" : "text-primary-strong",
          )}
        >
          {e.daysLeft === 0 ? "Today" : `${e.daysLeft} ${e.daysLeft === 1 ? "day" : "days"}`}
        </span>
      </td>
      <td className="py-3 pr-5 pl-3 text-right">
        <RetailerMark retailer={view.retailer} />
      </td>
    </tr>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-72" />
      <div className="grid grid-cols-2 gap-4 @4xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-64" />
      <Skeleton className="h-64" />
    </div>
  );
}
