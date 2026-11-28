import { ArrowRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDaysLeft } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import type { ItemView } from "@/lib/domain/views";
import { cn } from "@/lib/utils";
import { ProductArt } from "./product-art";

/** The card in the swipe deck (mobile + tablet). Pure presentation. */
export function OpportunityCard({
  view,
  position,
  total,
  className,
}: {
  view: ItemView;
  position: number;
  total: number;
  className?: string;
}) {
  const { evaluation: e, product, retailer, purchase } = view;
  const unverified = e.state === "PRICE_DROP";
  const urgent = e.daysLeft <= 1;

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card p-4 shadow-float select-none [container-type:size]",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        {unverified ? (
          <Badge variant="warning" caps>
            Check match
          </Badge>
        ) : urgent ? (
          <Badge variant="danger" caps>
            {e.daysLeft === 0 ? "Last day" : "Ends tomorrow"}
          </Badge>
        ) : (
          <Badge variant="success" caps>
            Price dropped
          </Badge>
        )}
        <span className="tabular text-xs font-medium text-muted-foreground">
          {position} of {total}
        </span>
      </div>

      <ProductArt
        category={product.category}
        className="mt-3 min-h-0 w-full flex-1 [@container(max-height:270px)]:hidden"
        rounded="rounded-2xl"
      />

      <div className="mt-3 text-center [@container(max-height:270px)]:mt-auto">
        <p className="text-xs text-muted-foreground">{retailer.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[17px] leading-snug font-semibold tracking-tight">{product.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Purchased {formatDate(purchase.purchasedOn)} · {formatDaysLeft(e.daysLeft).toLowerCase()}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center border-t border-border pt-3 text-center [@container(max-height:400px)]:mt-2 [@container(max-height:400px)]:pt-2">
        <div>
          <p className="text-[11px] text-muted-foreground">You paid</p>
          <p className="tabular text-[15px] font-semibold">{formatMoney(e.paidUnit)}</p>
        </div>
        <ArrowRightIcon className="size-4 text-muted-foreground" />
        <div>
          <p className="text-[11px] text-muted-foreground">Now</p>
          <p className="tabular text-[15px] font-semibold text-primary-strong">{formatMoney(e.displayPrice)}</p>
        </div>
      </div>

      <div className="mt-3 rounded-2xl bg-primary-soft px-3 py-2.5 text-center [@container(max-height:400px)]:mt-2 [@container(max-height:400px)]:py-2">
        <p className="text-xs font-medium text-primary-strong">
          {unverified ? "If it's the same product, you could get back" : "You could get back"}
        </p>
        <p className="tabular text-[28px] leading-tight font-bold tracking-tight text-primary-strong [@container(max-height:400px)]:text-2xl">
          {formatMoney(e.potentialSavings)}
        </p>
      </div>
    </div>
  );
}
