import { CheckIcon, XIcon } from "lucide-react";
import { claimStepIndex } from "@/lib/domain/claims";
import { formatDate } from "@/lib/domain/dates";
import { CLAIM_STEPS } from "@/lib/domain/labels";
import type { Claim } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/** Prepared → Sent → Approved → Recovered. */
export function ClaimProgress({ claim, compact }: { claim: Claim; compact?: boolean }) {
  const active = claimStepIndex(claim.state);
  const denied = claim.state === "CLAIM_DENIED";
  const dates = new Map(claim.history.map((h) => [h.state, h.at]));

  return (
    <ol className="flex w-full items-start">
      {CLAIM_STEPS.map((step, i) => {
        const done = i < active || (i === active && claim.state === "RECOVERED");
        const current = i === active && !done;
        const failed = denied && i === 2;
        const label = failed ? "Denied" : step.label;
        const at = dates.get(failed ? "CLAIM_DENIED" : step.state);
        return (
          <li key={step.state} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-[11px] right-1/2 h-0.5 w-full -translate-y-1/2",
                  i <= active ? "bg-primary" : "bg-border",
                  failed && "bg-danger/50",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-[22px] place-items-center rounded-full border-2 text-[10px] font-bold",
                done && "border-primary bg-primary text-primary-foreground",
                current && !failed && "border-primary bg-card text-primary-strong",
                failed && "border-danger bg-danger text-white",
                !done && !current && !failed && "border-border bg-card text-muted-foreground",
              )}
            >
              {failed ? <XIcon className="size-3" strokeWidth={3} /> : done ? <CheckIcon className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={cn(
                "mt-1.5 text-[11px] font-semibold",
                done || current ? "text-foreground" : "text-muted-foreground",
                failed && "text-danger",
              )}
            >
              {label}
            </span>
            {!compact && at && <span className="text-[10px] text-muted-foreground">{formatDate(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
