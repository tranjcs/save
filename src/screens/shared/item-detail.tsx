"use client";

import { ArrowRightIcon, ChevronRightIcon, EyeOffIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { claimActions } from "@/components/app/claim-actions";
import { ClaimProgress } from "@/components/app/claim-progress";
import { EligibilityChecklist, PolicyCard, PriceHistory, StoredData } from "@/components/app/item-details";
import { ProductArt } from "@/components/app/product-art";
import { Ready } from "@/components/app/ready";
import { RetailerMark } from "@/components/app/retailer-mark";
import { StateBadge } from "@/components/app/state-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, formatDaysLeft } from "@/lib/domain/dates";
import { isOpportunity } from "@/lib/domain/evaluate";
import { CHANNEL_LABEL, PRICE_TYPE_LABEL } from "@/lib/domain/labels";
import { formatMoney, formatMoneyShort } from "@/lib/domain/money";
import type { ItemView } from "@/lib/domain/views";
import { useAppStore, useView } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "../shells/mobile-shell";
import { PageHeader } from "../shells/desktop-shell";

export function ItemDetailRoute({ variant }: { variant: "mobile" | "wide" }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Ready>
      <ItemDetail itemId={id} variant={variant} />
    </Ready>
  );
}

function ItemDetail({ itemId, variant }: { itemId: string; variant: "mobile" | "wide" }) {
  const view = useView(itemId);
  if (!view) {
    return (
      <>
        {variant === "mobile" && <MobilePageHeader title="Purchase" back="/purchases" />}
        <div className="grid place-items-center px-6 py-24 text-center">
          <p className="text-lg font-semibold">We couldn&apos;t find that purchase</p>
          <p className="mt-1 text-sm text-muted-foreground">It may have been removed from this browser.</p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/purchases">See all purchases</Link>
          </Button>
        </div>
      </>
    );
  }
  return variant === "mobile" ? <MobileDetail view={view} /> : <WideDetail view={view} />;
}

// ---------------------------------------------------------------------------

function amountFor(view: ItemView): { label: string; value: number; tone: "money" | "neutral" | "muted" } | null {
  const { state, potentialSavings } = view.evaluation;
  if (state === "ELIGIBLE") return { label: "You could get back", value: potentialSavings, tone: "money" };
  if (state === "PRICE_DROP") return { label: "Could get back, if it matches", value: potentialSavings, tone: "money" };
  if (state === "RECOVERED") return { label: "Recovered", value: view.claimAmount, tone: "money" };
  if (state === "CLAIM_APPROVED") return { label: "Approved", value: view.claimAmount, tone: "money" };
  if (state.startsWith("CLAIM_")) return { label: "Claim amount", value: view.claimAmount, tone: "neutral" };
  return null;
}

function PrimaryAction({ view, className, size }: { view: ItemView; className?: string; size?: "default" | "lg" }) {
  const { state, potentialSavings } = view.evaluation;
  const money = formatMoneyShort(view.claimAmount || potentialSavings);
  const label: Partial<Record<typeof state, string>> = {
    ELIGIBLE: `Get ${money} back`,
    PRICE_DROP: "Confirm it's the same product",
    CLAIM_READY: "Open prepared claim",
    CLAIM_SUBMITTED: "Update claim status",
    CLAIM_APPROVED: `I got the ${money}`,
    CLAIM_DENIED: "Review claim",
  };
  const text = label[state];
  if (!text) return null;
  return (
    <Button
      size={size}
      className={className}
      onClick={() => (state === "CLAIM_APPROVED" ? claimActions.advance(view, "RECOVERED") : claimActions.claim(view))}
    >
      {text}
    </Button>
  );
}

function MoreMenu({ view }: { view: ItemView }) {
  const router = useRouter();
  const remove = () => {
    useAppStore.getState().removeItem(view.item.id);
    toast(`Stopped watching your ${view.product.shortName}`, { description: "Removed from this browser." });
    router.push("/purchases");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="More options">
          <MoreHorizontalIcon className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isOpportunity(view.evaluation.state) && !view.hiddenBySkip && (
          <DropdownMenuItem onSelect={() => claimActions.skip(view)}>
            <EyeOffIcon /> Skip this drop
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="danger" onSelect={remove}>
          <Trash2Icon /> Stop watching &amp; remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Prices({ view, compact }: { view: ItemView; compact?: boolean }) {
  const e = view.evaluation;
  const amount = amountFor(view);
  const nowLabel = e.bestQualifying ? PRICE_TYPE_LABEL[e.bestQualifying.priceType] : e.currentListing ? PRICE_TYPE_LABEL[e.currentListing.priceType] : null;
  return (
    <div className={cn("rounded-2xl border border-border bg-subtle", compact ? "p-3" : "p-4")}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div>
          <p className="text-xs text-muted-foreground">You paid{e.quantity > 1 ? ` (×${e.quantity})` : ""}</p>
          <p className="tabular text-lg font-semibold">{formatMoney(e.paidUnit)}</p>
        </div>
        <ArrowRightIcon className="size-4 text-muted-foreground" />
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Now{nowLabel ? ` · ${nowLabel}` : ""}</p>
          <p className={cn("tabular text-lg font-semibold", e.displayPrice < e.paidUnit && isOpportunity(e.state) && "text-primary-strong")}>
            {formatMoney(e.displayPrice)}
          </p>
        </div>
      </div>
      {amount && (
        <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
          <p className="text-sm text-muted-foreground">{amount.label}</p>
          <p className={cn("tabular text-2xl font-bold tracking-tight", amount.tone === "money" && "text-primary-strong")}>
            {formatMoney(amount.value)}
          </p>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">{e.reason}</p>
    </div>
  );
}

function WindowLine({ view }: { view: ItemView }) {
  const e = view.evaluation;
  const closed = e.daysLeft < 0;
  return (
    <span className={cn(!closed && e.daysLeft <= 2 && "font-semibold text-danger")}>
      {closed ? `Window closed ${formatDate(e.windowEndsOn)}` : `${formatDaysLeft(e.daysLeft)} · until ${formatDate(e.windowEndsOn)}`}
    </span>
  );
}

// ---------------------------------------------------------------------------

function MobileDetail({ view }: { view: ItemView }) {
  const { product, retailer, purchase, claim, evaluation: e } = view;
  const hasAction = Boolean(
    e.state === "ELIGIBLE" || e.state === "PRICE_DROP" || (claim && e.state !== "RECOVERED" && e.state !== "EXPIRED"),
  );
  return (
    <>
      <MobilePageHeader title={retailer.shortName} back action={<MoreMenu view={view} />} />
      <div className={cn("space-y-6 px-4", hasAction ? "pb-28" : "pb-10")}>
        <div>
          <ProductArt category={product.category} className="aspect-[16/10] w-full" rounded="rounded-3xl" />
          <div className="mt-4 flex items-center gap-2">
            <StateBadge state={e.state} caps />
            <span className="text-xs text-muted-foreground">
              <WindowLine view={view} />
            </span>
          </div>
          <h1 className="mt-2 text-xl leading-snug font-bold tracking-tight">{product.name}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {product.variant ? `${product.variant} · ` : ""}
            {retailer.name} · {formatDate(purchase.purchasedOn)}
          </p>
        </div>
        <Prices view={view} />
        {claim && (
          <div className="rounded-2xl border border-border p-4">
            <ClaimProgress claim={claim} />
          </div>
        )}
        <EligibilityChecklist view={view} />
        <PriceHistory view={view} />
        <PolicyCard view={view} className="rounded-2xl border border-border p-4" />
        <div className="rounded-2xl border border-border p-4">
          <StoredData view={view} />
        </div>
      </div>
      {hasAction && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[520px] border-t border-border bg-card/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
          <PrimaryAction view={view} size="lg" className="w-full" />
        </div>
      )}
    </>
  );
}

function WideDetail({ view }: { view: ItemView }) {
  const { product, retailer, purchase, claim, evaluation: e } = view;
  return (
    <div className="@container mx-auto max-w-6xl space-y-6 p-6 lg:p-8">
      <PageHeader
        title={
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Link href="/purchases" className="hover:text-foreground">
              Purchases
            </Link>
            <ChevronRightIcon className="size-4" />
            <span className="truncate text-foreground">{product.name}</span>
          </nav>
        }
      />

      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-col gap-5 @xl:flex-row">
              <ProductArt category={product.category} className="aspect-[4/3] w-full shrink-0 @xl:w-56" rounded="rounded-2xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RetailerMark retailer={retailer} />
                    <span className="text-sm font-medium">{retailer.name}</span>
                  </div>
                  <MoreMenu view={view} />
                </div>
                <h1 className="mt-2 text-2xl leading-tight font-bold tracking-tight">{product.name}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {product.variant ? `${product.variant} · ` : ""}Bought {CHANNEL_LABEL[purchase.channel]}{" "}
                  {formatDate(purchase.purchasedOn, { year: true })}
                  {purchase.orderNumber ? ` · Order ${purchase.orderNumber}` : ""}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <StateBadge state={e.state} caps />
                  <WindowLine view={view} />
                </div>
                <div className="mt-4">
                  <Prices view={view} compact />
                </div>
              </div>
            </div>
          </Card>

          <div className="grid gap-6 @2xl:grid-cols-2">
            <Card className="p-5">
              <EligibilityChecklist view={view} />
              {e.checks.length === 0 && <p className="text-sm text-muted-foreground">{e.reason}</p>}
            </Card>
            <Card className="p-5">
              <PriceHistory view={view} />
            </Card>
          </div>
        </div>

        <aside className="space-y-6">
          {(claim || isOpportunity(e.state)) && (
            <Card className="space-y-4 p-5">
              <h2 className="text-sm font-semibold">{claim ? "Your claim" : "Next step"}</h2>
              {claim ? (
                <ClaimProgress claim={claim} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {e.state === "PRICE_DROP"
                    ? "Confirm it's the same product and we'll prepare the claim."
                    : `We'll prepare a ready-to-send request for ${retailer.shortName}. It takes about a minute to send.`}
                </p>
              )}
              <PrimaryAction view={view} className="w-full" />
            </Card>
          )}
          <Card className="p-5">
            <PolicyCard view={view} />
          </Card>
          <Card className="p-5">
            <StoredData view={view} />
          </Card>
        </aside>
      </div>
    </div>
  );
}
