"use client";

import Link from "next/link";
import { claimActions } from "@/components/app/claim-actions";
import { ClaimProgress } from "@/components/app/claim-progress";
import { ProductArt } from "@/components/app/product-art";
import { StateBadge } from "@/components/app/state-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import type { ItemView } from "@/lib/domain/views";
import { useSummary, useViews } from "@/lib/store";
import { cn } from "@/lib/utils";

const ACTION: Record<string, string> = {
  CLAIM_READY: "Send claim",
  CLAIM_SUBMITTED: "Update status",
  CLAIM_APPROVED: "Mark received",
  CLAIM_DENIED: "Review",
};

export function useClaimViews() {
  const views = useViews();
  const withClaims = views.filter((v) => v.claim);
  const active = withClaims
    .filter((v) => v.evaluation.state !== "RECOVERED" && v.evaluation.state !== "EXPIRED")
    .sort((a, b) => (a.claim!.updatedAt < b.claim!.updatedAt ? 1 : -1));
  const done = withClaims
    .filter((v) => v.evaluation.state === "RECOVERED")
    .sort((a, b) => (a.claim!.updatedAt < b.claim!.updatedAt ? 1 : -1));
  return { active, done };
}

export function ClaimTotals({ className }: { className?: string }) {
  const s = useSummary();
  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-xs text-muted-foreground">Recovered</p>
        <p className="tabular text-2xl font-bold tracking-tight text-primary-strong">{formatMoney(s.recovered)}</p>
        <p className="text-xs text-muted-foreground">
          {s.recoveredCount} {s.recoveredCount === 1 ? "claim" : "claims"}
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-xs text-muted-foreground">In progress</p>
        <p className="tabular text-2xl font-bold tracking-tight">{formatMoney(s.inFlight)}</p>
        <p className="text-xs text-muted-foreground">
          {s.claimCount} {s.claimCount === 1 ? "claim" : "claims"}
        </p>
      </div>
    </div>
  );
}

export function ClaimCard({ view, className }: { view: ItemView; className?: string }) {
  const { claim, product, retailer, evaluation: e } = view;
  if (!claim) return null;
  const action = ACTION[e.state];
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4", className)}>
      <div className="flex items-start gap-3">
        <ProductArt category={product.category} className="size-12 shrink-0" rounded="rounded-xl" />
        <div className="min-w-0 flex-1">
          <Link href={`/purchases/${view.item.id}`} className="block truncate text-sm font-semibold hover:underline">
            {product.name}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            {retailer.shortName} · started {formatDate(claim.createdAt)}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("tabular text-base font-bold", e.state === "RECOVERED" || e.state === "CLAIM_APPROVED" ? "text-primary-strong" : "")}>
            {formatMoney(view.claimAmount)}
          </p>
          <StateBadge state={e.state} />
        </div>
      </div>
      <div className="mt-4">
        <ClaimProgress claim={claim} />
      </div>
      {action && (
        <div className="mt-4 flex justify-end">
          <Button size="sm" variant={e.state === "CLAIM_READY" || e.state === "CLAIM_APPROVED" ? "default" : "outline"} onClick={() => claimActions.open(view.item.id)}>
            {action}
          </Button>
        </div>
      )}
    </div>
  );
}

export function ClaimsSections({ grid }: { grid?: boolean }) {
  const { active, done } = useClaimViews();
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-sm font-semibold">In progress</h2>
        {active.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No open claims. Swipe right on a price drop to start one.
          </p>
        ) : (
          <div className={cn("grid gap-3", grid && "@2xl:grid-cols-2")}>
            {active.map((v) => (
              <ClaimCard key={v.item.id} view={v} />
            ))}
          </div>
        )}
      </section>
      {done.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Recovered</h2>
          <div className={cn("grid gap-3", grid && "@2xl:grid-cols-2")}>
            {done.map((v) => (
              <ClaimCard key={v.item.id} view={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
