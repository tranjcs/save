"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCanonicalPathname } from "@/lib/use-canonical-pathname";
import { useEffect } from "react";
import { ActivityFeed } from "@/components/app/activity-feed";
import { Ready } from "@/components/app/ready";
import { RetailerMark } from "@/components/app/retailer-mark";
import { StateBadge } from "@/components/app/state-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { formatDate, formatDaysLeft } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import { useAppStore, useViews } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PageHeader } from "../shells/desktop-shell";
import { ClaimsSections, ClaimTotals } from "../shared/claims";
import { countByFilter, FILTERS, filterViews, parseFilter, rowSummary, type PurchaseFilter } from "../shared/purchase-filters";
import { ItemCell } from "./overview";

const TITLES: Record<PurchaseFilter, string> = {
  all: "Purchases",
  drops: "Price drops",
  watching: "Watching",
  claims: "Claims",
  expired: "Expired",
};

export function DesktopPurchases() {
  const filter = parseFilter(useSearchParams().get("filter"));
  return (
    <div className="@container mx-auto max-w-6xl space-y-6 p-6 lg:p-8">
      <PageHeader title={TITLES[filter]} subtitle="Everything we're watching, with what you paid and what it costs now." />
      <Ready>
        <PurchasesTable filter={filter} />
      </Ready>
    </div>
  );
}

function PurchasesTable({ filter }: { filter: PurchaseFilter }) {
  const router = useRouter();
  const pathname = useCanonicalPathname();
  const views = useViews();
  const counts = countByFilter(views);
  const rows = filterViews(views, filter);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Segmented
          value={filter}
          onChange={(f) => router.replace(f === "all" ? pathname : `${pathname}?filter=${f}`, { scroll: false })}
          options={FILTERS.map((f) => ({ ...f, count: counts[f.value] }))}
        />
        <Button asChild size="sm" variant="outline">
          <Link href="/add">
            <PlusIcon /> Add a purchase
          </Link>
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="border-t border-border px-5 py-16 text-center text-sm text-muted-foreground">Nothing here right now.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-subtle text-left text-xs text-muted-foreground">
                <th className="py-2.5 pr-3 pl-5 font-medium">Item</th>
                <th className="hidden px-3 py-2.5 font-medium @4xl:table-cell">Store</th>
                <th className="hidden px-3 py-2.5 text-right font-medium @3xl:table-cell">Paid</th>
                <th className="hidden px-3 py-2.5 text-right font-medium @3xl:table-cell">Now</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="hidden px-3 py-2.5 font-medium @5xl:table-cell">Window</th>
                <th className="py-2.5 pr-5 pl-3 text-right font-medium">Money</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((v) => {
                const s = rowSummary(v);
                const e = v.evaluation;
                return (
                  <tr
                    key={v.item.id}
                    className="cursor-pointer transition-colors hover:bg-subtle"
                    onClick={(ev) => {
                      if ((ev.target as HTMLElement).closest("a,button")) return;
                      router.push(`/purchases/${v.item.id}`);
                    }}
                  >
                    <td className="py-3 pr-3 pl-5">
                      <ItemCell view={v} />
                    </td>
                    <td className="hidden px-3 py-3 @4xl:table-cell">
                      <span className="flex items-center gap-2">
                        <RetailerMark retailer={v.retailer} className="size-5 text-[10px]" />
                        {v.retailer.shortName}
                      </span>
                    </td>
                    <td className="tabular hidden px-3 py-3 text-right @3xl:table-cell">{formatMoney(e.paidUnit)}</td>
                    <td className="tabular hidden px-3 py-3 text-right @3xl:table-cell">{formatMoney(e.displayPrice)}</td>
                    <td className="px-3 py-3">
                      <StateBadge state={e.state} />
                    </td>
                    <td className={cn("hidden px-3 py-3 text-xs @5xl:table-cell", e.daysLeft >= 0 && e.daysLeft <= 2 ? "font-semibold text-danger" : "text-muted-foreground")}>
                      {e.state === "RECOVERED" ? `Recovered ${formatDate(v.claim!.updatedAt)}` : formatDaysLeft(e.daysLeft)}
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <p
                        className={cn(
                          "tabular font-semibold",
                          s.tone === "money" && "text-primary-strong",
                          s.tone === "warning" && "text-warning",
                          s.tone === "danger" && "text-danger",
                          s.tone === "muted" && "text-muted-foreground",
                        )}
                      >
                        {s.value}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{s.caption}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function DesktopClaims() {
  return (
    <div className="@container mx-auto max-w-6xl space-y-6 p-6 lg:p-8">
      <PageHeader title="Claims" subtitle="Track each request from prepared to money back." />
      <Ready>
        <ClaimTotals className="@3xl:max-w-xl" />
        <div className="mt-6">
          <ClaimsSections grid />
        </div>
      </Ready>
    </div>
  );
}

export function DesktopActivity() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 lg:p-8">
      <PageHeader title="Activity" subtitle="Every price change and claim update, newest first." />
      <Ready>
        <ActivityCard />
      </Ready>
    </div>
  );
}

function ActivityCard() {
  const markSeen = useAppStore((s) => s.markActivitySeen);
  useEffect(() => {
    markSeen();
  }, [markSeen]);
  return (
    <Card className="p-3">
      <ActivityFeed />
    </Card>
  );
}
