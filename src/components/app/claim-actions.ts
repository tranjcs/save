"use client";

import { toast } from "sonner";
import { formatMoneyShort } from "@/lib/domain/money";
import type { ClaimState } from "@/lib/domain/types";
import type { ItemView } from "@/lib/domain/views";
import { useAppStore } from "@/lib/store";
import { useUi } from "@/lib/ui-store";

/** User actions on an opportunity, with consistent money-first feedback. */
export const claimActions = {
  /** Swipe right / "Get $X back": prepare the claim and show it. */
  claim(view: ItemView) {
    const { state } = view.evaluation;
    if (state === "ELIGIBLE") useAppStore.getState().startClaim(view.item.id);
    useUi.getState().openClaim(view.item.id);
  },

  open(itemId: string) {
    useUi.getState().openClaim(itemId);
  },

  /** Swipe left: hide until the price drops further or the window nearly closes. */
  skip(view: ItemView) {
    useAppStore.getState().skip(view.item.id);
    toast(`Skipped your ${view.product.shortName}`, {
      description: "We'll bring it back if the price drops more or the window is about to close.",
      action: { label: "Undo", onClick: () => useAppStore.getState().undoSkip(view.item.id) },
    });
  },

  confirmMatch(view: ItemView) {
    const store = useAppStore.getState();
    store.confirmMatch(view.item.id);
    store.startClaim(view.item.id);
  },

  rejectMatch(view: ItemView) {
    useAppStore.getState().skip(view.item.id);
    useUi.getState().closeClaim();
    toast("Thanks, we won't claim that one", {
      description: `We'll keep watching your ${view.product.shortName} for an exact match.`,
    });
  },

  advance(view: ItemView, to: ClaimState) {
    useAppStore.getState().advanceClaim(view.item.id, to);
    const money = formatMoneyShort(view.claimAmount);
    const store = view.retailer.shortName;
    switch (to) {
      case "CLAIM_SUBMITTED":
        useUi.getState().closeClaim();
        toast.success(`Claim sent to ${store}`, { description: `We'll track your ${money} under Claims.` });
        break;
      case "CLAIM_APPROVED":
        toast.success(`Your ${money} claim was approved`, { description: "Mark it recovered once the refund lands." });
        break;
      case "CLAIM_DENIED":
        toast(`${store} declined the claim`, { description: "You can try again or remove it." });
        break;
      case "RECOVERED":
        toast.success(`${money} recovered`, { description: "Nice. That's money back in your pocket." });
        break;
      case "CLAIM_READY":
        toast("Claim reopened", { description: "Send it again when you're ready." });
        break;
    }
  },

  cancel(view: ItemView) {
    useAppStore.getState().cancelClaim(view.item.id);
    useUi.getState().closeClaim();
    toast("Claim removed", { description: `Your ${view.product.shortName} is back in your price drops.` });
  },
};

export async function copyText(text: string, what = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(what);
  } catch {
    toast("Couldn't copy automatically", { description: "Select the text and copy it manually." });
  }
}
