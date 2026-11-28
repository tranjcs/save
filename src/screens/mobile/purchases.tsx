"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCanonicalPathname } from "@/lib/use-canonical-pathname";
import { ProductArt } from "@/components/app/product-art";
import { Ready } from "@/components/app/ready";
import { formatDate } from "@/lib/domain/dates";
import type { ItemView } from "@/lib/domain/views";
import { useViews } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "../shells/mobile-shell";
import { countByFilter, FILTERS, filterViews, parseFilter, rowSummary } from "../shared/purchase-filters";

export function MobilePurchases() {
  return (
    <>
      <MobilePageHeader
        title="Purchases"
        action={
          <Link href="/add" aria-label="Add a purchase" className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
            <PlusIcon className="size-5" />
          </Link>
        }
      />
      <Ready>
        <PurchaseList />
      </Ready>
    </>
  );
}

function PurchaseList() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = useCanonicalPathname();
  const filter = parseFilter(params.get("filter"));
  const views = useViews();
  const counts = countByFilter(views);
  const list = filterViews(views, filter);

  return (
    <div className="pb-6">
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-1 pb-3">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={f.value === filter}
            onClick={() => router.replace(f.value === "all" ? pathname : `${pathname}?filter=${f.value}`, { scroll: false })}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
              f.value === filter
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {f.label}
            <span className="tabular text-[11px] opacity-70">{counts[f.value]}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="px-8 py-16 text-center text-sm text-muted-foreground">Nothing here right now.</p>
      ) : (
        <ul className="mx-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {list.map((v) => (
            <li key={v.item.id}>
              <PurchaseRow view={v} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PurchaseRow({ view }: { view: ItemView }) {
  const s = rowSummary(view);
  return (
    <Link href={`/purchases/${view.item.id}`} className="flex items-center gap-3 px-3 py-3 active:bg-muted">
      <ProductArt category={view.product.category} className="size-14 shrink-0" rounded="rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{view.product.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {view.retailer.shortName} · {formatDate(view.purchase.purchasedOn)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "tabular text-sm font-bold",
            s.tone === "money" && "text-primary-strong",
            s.tone === "warning" && "text-warning",
            s.tone === "danger" && "text-danger",
            s.tone === "muted" && "text-muted-foreground",
          )}
        >
          {s.value}
        </p>
        <p className="max-w-28 truncate text-[11px] text-muted-foreground">{s.caption}</p>
      </div>
    </Link>
  );
}
