"use client";

import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CopyIcon,
  GlobeIcon,
  MailIcon,
  MessageCircleIcon,
  PartyPopperIcon,
  StoreIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { prepareClaim } from "@/lib/domain/claim-message";
import { formatDate } from "@/lib/domain/dates";
import { PRICE_TYPE_LABEL } from "@/lib/domain/labels";
import { formatMoney, formatMoneyShort } from "@/lib/domain/money";
import type { ClaimMethodType } from "@/lib/domain/types";
import type { ItemView } from "@/lib/domain/views";
import { useView } from "@/lib/store";
import { useUi } from "@/lib/ui-store";
import { claimActions, copyText } from "./claim-actions";
import { ClaimProgress } from "./claim-progress";
import { ProductArt } from "./product-art";

const METHOD_ICON: Record<ClaimMethodType, typeof MailIcon> = {
  online_chat: MessageCircleIcon,
  online_form: GlobeIcon,
  email: MailIcon,
  in_store: StoreIcon,
};

/** The prepared claim (PRD §15 Level 3), rendered once per device layout. */
export function ClaimSheet({ side }: { side: "bottom" | "right" }) {
  const itemId = useUi((s) => s.claimItemId);
  const close = useUi((s) => s.closeClaim);
  const view = useView(itemId);

  return (
    <Sheet open={Boolean(itemId && view)} onOpenChange={(open) => !open && close()}>
      <SheetContent side={side} aria-describedby={undefined}>
        {view && <ClaimBody view={view} side={side} />}
      </SheetContent>
    </Sheet>
  );
}

function ClaimBody({ view, side }: { view: ItemView; side: "bottom" | "right" }) {
  const close = useUi((s) => s.closeClaim);
  const { evaluation: e, product, retailer, claim } = view;
  const state = e.state;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 px-5 pt-4 pb-3 pr-12">
        <ProductArt category={product.category} className="size-12 shrink-0" rounded="rounded-lg" />
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{retailer.name}</p>
          <p className="truncate text-sm font-semibold">{product.name}</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {state === "PRICE_DROP" && <ConfirmMatch view={view} />}
        {state === "ELIGIBLE" && !claim && <NotPrepared view={view} />}
        {state === "CLAIM_READY" && <Prepared view={view} />}
        {claim && state !== "CLAIM_READY" && state !== "EXPIRED" && <Tracking view={view} />}
        {state === "EXPIRED" && (
          <div className="rounded-xl bg-muted p-4 text-sm">
            <SheetTitle className="mb-1 text-base">This window has closed</SheetTitle>
            <p className="text-muted-foreground">{e.reason}</p>
          </div>
        )}
        {(state === "MONITORING" || state === "NOT_ELIGIBLE") && (
          <div className="rounded-xl bg-muted p-4 text-sm">
            <SheetTitle className="mb-1 text-base">Nothing to claim right now</SheetTitle>
            <p className="text-muted-foreground">{e.reason}</p>
          </div>
        )}
      </div>

      <Footer view={view} onClose={close} side={side} />
    </div>
  );
}

function Amounts({ view }: { view: ItemView }) {
  const { evaluation: e } = view;
  const amount = view.claimAmount || e.potentialSavings;
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl border border-border bg-subtle p-3">
      <div>
        <p className="text-[11px] text-muted-foreground">You paid</p>
        <p className="tabular text-[15px] font-semibold">{formatMoney(e.paidUnit)}</p>
      </div>
      <ArrowRightIcon className="size-4 text-muted-foreground" />
      <div className="text-right">
        <p className="text-[11px] text-muted-foreground">
          Now{e.bestQualifying ? ` · ${PRICE_TYPE_LABEL[e.bestQualifying.priceType]}` : ""}
        </p>
        <p className="tabular text-[15px] font-semibold text-primary-strong">
          {formatMoney(e.bestQualifying?.price ?? e.displayPrice)}
        </p>
      </div>
      <div className="col-span-3 mt-1 flex items-baseline justify-between border-t border-border pt-2">
        <p className="text-xs text-muted-foreground">
          Potential refund{e.quantity > 1 ? ` (×${e.quantity})` : ""}
        </p>
        <p className="tabular text-lg font-bold text-primary-strong">{formatMoney(amount)}</p>
      </div>
    </div>
  );
}

function ConfirmMatch({ view }: { view: ItemView }) {
  const { evaluation: e, product, retailer } = view;
  const offer = e.bestQualifying;
  return (
    <div className="space-y-4">
      <div>
        <Badge variant="warning" caps>
          Check the match
        </Badge>
        <SheetTitle className="mt-2">Is this the same product?</SheetTitle>
        <SheetDescription className="mt-1">
          You added this without a product code, so we matched it by name. We only prepare claims for exact matches.
        </SheetDescription>
      </div>
      <div className="grid gap-2 text-sm">
        <div className="rounded-xl border border-border p-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">You bought</p>
          <p className="mt-0.5 font-medium">{product.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatMoney(e.paidUnit)} · {formatDate(view.purchase.purchasedOn)}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            We found at {retailer.shortName}
          </p>
          <p className="mt-0.5 font-medium">{product.name}</p>
          <p className="text-xs text-muted-foreground">
            {offer ? `${formatMoney(offer.price)} · ${offer.url.replace(/^https?:\/\//, "")}` : ""}
          </p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Check the model, size and color. If it matches, you could get {formatMoneyShort(e.potentialSavings)} back.
      </p>
    </div>
  );
}

function NotPrepared({ view }: { view: ItemView }) {
  return (
    <div className="space-y-4">
      <SheetTitle>Get {formatMoneyShort(view.evaluation.potentialSavings)} back</SheetTitle>
      <Amounts view={view} />
      <p className="text-sm text-muted-foreground">{view.evaluation.reason}</p>
    </div>
  );
}

function Prepared({ view }: { view: ItemView }) {
  const { retailer } = view;
  const prepared = useMemo(() => prepareClaim(view), [view]);
  const method = retailer.policy.claimMethod;
  const Icon = METHOD_ICON[method.type];
  const amount = view.claimAmount || view.evaluation.potentialSavings;

  return (
    <div className="space-y-5">
      <div>
        <Badge variant="info" caps>
          Ready to send
        </Badge>
        <SheetTitle className="mt-2 text-xl">
          Get {formatMoneyShort(amount)} back from {retailer.shortName}
        </SheetTitle>
        <SheetDescription className="mt-1">
          We prepared everything. Send it and {retailer.shortName} confirms the final amount.
        </SheetDescription>
      </div>

      <Amounts view={view} />

      <section className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <StepDot n={1} /> Where to send it
        </h3>
        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{method.label}</p>
            <p className="truncate text-xs text-muted-foreground">{method.destination}</p>
          </div>
          {method.type !== "in_store" && (
            <Button variant="ghost" size="icon-sm" aria-label="Copy destination" onClick={() => copyText(method.destination, "Copied")}>
              <CopyIcon />
            </Button>
          )}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <StepDot n={2} /> Your request
          </h3>
          <Button variant="soft" size="sm" onClick={() => copyText(prepared.message, "Message copied")}>
            <CopyIcon /> Copy
          </Button>
        </div>
        {method.type === "email" && (
          <p className="text-xs text-muted-foreground">
            Subject: <span className="font-medium text-foreground">{prepared.subject}</span>
          </p>
        )}
        <pre className="max-h-56 overflow-y-auto rounded-xl bg-muted p-3 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
          {prepared.message}
        </pre>
      </section>

      <section className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <StepDot n={3} /> Have these ready
        </h3>
        <ul className="space-y-1.5 text-sm">
          {retailer.policy.requiredDocumentation.map((doc) => (
            <li key={doc} className="flex items-start gap-2">
              <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-primary" />
              {doc}
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-border p-3 text-xs">
          {prepared.facts.map((f) => (
            <div key={f.label} className="contents">
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="tabular truncate text-right font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Potential savings aren&apos;t guaranteed until {retailer.shortName} approves. {retailer.policy.verification}{" "}
        <span className="italic">Demo policy for a fictional retailer.</span>
      </p>
    </div>
  );
}

function Tracking({ view }: { view: ItemView }) {
  const { claim, retailer } = view;
  if (!claim) return null;
  const amount = formatMoneyShort(view.claimAmount);
  const title: Record<string, string> = {
    CLAIM_SUBMITTED: `Waiting on ${retailer.shortName}`,
    CLAIM_APPROVED: `Approved: ${amount} is on its way`,
    CLAIM_DENIED: `${retailer.shortName} declined this one`,
    RECOVERED: `${amount} recovered`,
  };
  return (
    <div className="space-y-5">
      {claim.state === "RECOVERED" && (
        <div className="grid place-items-center pt-2">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary-strong">
            <PartyPopperIcon className="size-7" />
          </span>
        </div>
      )}
      <div className={claim.state === "RECOVERED" ? "text-center" : ""}>
        <SheetTitle className="text-xl">{title[claim.state]}</SheetTitle>
        <SheetDescription className="mt-1">
          {claim.state === "CLAIM_SUBMITTED" && "Let us know what they say so we can keep your total accurate."}
          {claim.state === "CLAIM_APPROVED" && retailer.policy.verification}
          {claim.state === "CLAIM_DENIED" && "Retailers sometimes reverse this with a second request or a different agent."}
          {claim.state === "RECOVERED" && `${view.product.name} · ${retailer.shortName}`}
        </SheetDescription>
      </div>
      <div className="rounded-xl border border-border p-4">
        <ClaimProgress claim={claim} />
      </div>
      <Link
        href={`/purchases/${view.item.id}`}
        onClick={() => useUi.getState().closeClaim()}
        className="block text-center text-sm font-medium text-primary-strong hover:underline"
      >
        View purchase details
      </Link>
    </div>
  );
}

function Footer({ view, onClose, side }: { view: ItemView; onClose: () => void; side: "bottom" | "right" }) {
  const state = view.evaluation.state;
  const amount = formatMoneyShort(view.claimAmount || view.evaluation.potentialSavings);
  let actions: React.ReactNode = null;

  switch (state) {
    case "PRICE_DROP":
      actions = (
        <>
          <Button variant="outline" className="flex-1" onClick={() => claimActions.rejectMatch(view)}>
            Not the same
          </Button>
          <Button className="flex-1" onClick={() => claimActions.confirmMatch(view)}>
            Yes, same product
          </Button>
        </>
      );
      break;
    case "ELIGIBLE":
      actions = (
        <Button className="flex-1" onClick={() => claimActions.claim(view)}>
          Prepare my claim
        </Button>
      );
      break;
    case "CLAIM_READY":
      actions = (
        <>
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Later
          </Button>
          <Button className="flex-[2]" onClick={() => claimActions.advance(view, "CLAIM_SUBMITTED")}>
            I&apos;ve sent it
          </Button>
        </>
      );
      break;
    case "CLAIM_SUBMITTED":
      actions = (
        <>
          <Button variant="outline" className="flex-1" onClick={() => claimActions.advance(view, "CLAIM_DENIED")}>
            They declined
          </Button>
          <Button className="flex-1" onClick={() => claimActions.advance(view, "CLAIM_APPROVED")}>
            They approved
          </Button>
        </>
      );
      break;
    case "CLAIM_APPROVED":
      actions = (
        <Button className="flex-1" onClick={() => claimActions.advance(view, "RECOVERED")}>
          I got the {amount}
        </Button>
      );
      break;
    case "CLAIM_DENIED":
      actions = (
        <>
          <Button variant="outline" className="flex-1" onClick={() => claimActions.cancel(view)}>
            Remove claim
          </Button>
          <Button className="flex-1" onClick={() => claimActions.advance(view, "CLAIM_READY")}>
            Try again
          </Button>
        </>
      );
      break;
    default:
      actions = (
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Done
        </Button>
      );
  }

  return (
    <div className={side === "bottom" ? "border-t border-border px-5 pt-3 pb-4" : "border-t border-border px-5 py-4"}>
      <div className="flex gap-2">{actions}</div>
      {state === "CLAIM_READY" && (
        <button
          type="button"
          onClick={() => claimActions.cancel(view)}
          className="mt-2 w-full text-center text-xs text-muted-foreground hover:text-foreground"
        >
          Don&apos;t claim this
        </button>
      )}
    </div>
  );
}

function StepDot({ n }: { n: number }) {
  return (
    <span className="grid size-5 place-items-center rounded-full bg-primary-soft text-[11px] font-bold text-primary-strong">
      {n}
    </span>
  );
}
