"use client";

import { PlusIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { demoActions } from "@/components/app/demo-controls";
import { Ready } from "@/components/app/ready";
import { SwipeDeck } from "@/components/app/swipe-deck";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/domain/money";
import { useDeck, useSummary } from "@/lib/store";
import { MobileHomeHeader } from "../shells/mobile-shell";

export function MobileHome() {
  return (
    <>
      <MobileHomeHeader />
      <Ready fallback={<HomeSkeleton />}>
        <ForYou />
      </Ready>
    </>
  );
}

function ForYou() {
  const deck = useDeck();
  const summary = useSummary();
  const potential = deck.reduce((sum, v) => sum + v.evaluation.potentialSavings, 0);

  if (deck.length === 0) return <CaughtUp watching={summary.watchingCount} claims={summary.claimCount} />;

  return (
    <div className="flex h-[calc(100dvh-56px-68px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[460px] flex-col px-5 pb-4">
      <div className="pt-1 pb-4 text-center short:pb-3">
        <p className="text-[13px] font-medium text-muted-foreground">Potential savings</p>
        <p className="tabular text-[40px] leading-tight font-bold tracking-tight text-primary-strong short:text-[34px]">
          {formatMoney(potential)}
        </p>
        <p className="text-[13px] text-muted-foreground">
          {deck.length} price {deck.length === 1 ? "drop" : "drops"} found
        </p>
      </div>
      <SwipeDeck items={deck} className="min-h-0 flex-1" />
    </div>
  );
}

function CaughtUp({ watching, claims }: { watching: number; claims: number }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-primary-soft text-primary-strong">
        <ShieldCheckIcon className="size-10" />
      </span>
      <h2 className="mt-5 text-xl font-bold tracking-tight">You&apos;re all caught up</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {watching > 0
          ? `We're watching ${watching} ${watching === 1 ? "purchase" : "purchases"}. We'll tell you the moment we find money.`
          : "Add a purchase and we'll watch its price for you."}
      </p>
      {claims > 0 && (
        <Link href="/activity" className="mt-3 text-sm font-semibold text-primary-strong">
          {claims} {claims === 1 ? "claim" : "claims"} in progress →
        </Link>
      )}
      <div className="mt-7 flex w-full max-w-xs flex-col gap-2">
        <Button size="lg" asChild>
          <Link href="/add">
            <PlusIcon /> Add a purchase
          </Link>
        </Button>
        <Button size="lg" variant="outline" onClick={demoActions.priceCheck}>
          <RefreshCwIcon /> Run a price check (demo)
        </Button>
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-1 flex-col items-center px-5 pb-5">
      <Skeleton className="mt-2 h-4 w-28" />
      <Skeleton className="mt-2 h-10 w-40" />
      <Skeleton className="mt-2 mb-4 h-4 w-32" />
      <Skeleton className="h-[52dvh] w-full rounded-[1.75rem]" />
    </div>
  );
}
