import type { ClaimState } from "./types";

/** Allowed claim transitions (PRD §10: CLAIM → VERIFY → RECOVERED). */
export const CLAIM_TRANSITIONS: Record<ClaimState, ClaimState[]> = {
  CLAIM_READY: ["CLAIM_SUBMITTED"],
  CLAIM_SUBMITTED: ["CLAIM_APPROVED", "CLAIM_DENIED"],
  CLAIM_APPROVED: ["RECOVERED"],
  CLAIM_DENIED: ["CLAIM_READY"],
  RECOVERED: [],
};

export function canTransition(from: ClaimState, to: ClaimState): boolean {
  return CLAIM_TRANSITIONS[from].includes(to);
}

/** Index on the 4-step tracker (Prepared → Sent → Approved → Recovered). */
export function claimStepIndex(state: ClaimState): number {
  switch (state) {
    case "CLAIM_READY":
      return 0;
    case "CLAIM_SUBMITTED":
      return 1;
    case "CLAIM_APPROVED":
    case "CLAIM_DENIED":
      return 2;
    case "RECOVERED":
      return 3;
  }
}
