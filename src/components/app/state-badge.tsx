import { Badge } from "@/components/ui/badge";
import { STATE_LABEL } from "@/lib/domain/labels";
import type { OpportunityState } from "@/lib/domain/types";

const VARIANT: Record<OpportunityState, "neutral" | "success" | "warning" | "danger" | "info" | "outline"> = {
  MONITORING: "neutral",
  PRICE_DROP: "warning",
  ELIGIBLE: "success",
  NOT_ELIGIBLE: "outline",
  EXPIRED: "outline",
  CLAIM_READY: "info",
  CLAIM_SUBMITTED: "info",
  CLAIM_APPROVED: "success",
  CLAIM_DENIED: "danger",
  RECOVERED: "success",
};

export function StateBadge({ state, caps, className }: { state: OpportunityState; caps?: boolean; className?: string }) {
  return (
    <Badge variant={VARIANT[state]} caps={caps} className={className}>
      {STATE_LABEL[state]}
    </Badge>
  );
}
