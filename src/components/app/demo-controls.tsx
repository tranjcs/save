"use client";

import { CalendarClockIcon, FlaskConicalIcon, RefreshCwIcon, RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatMoneyShort } from "@/lib/domain/money";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * Demo-only controls. Prices in the MVP are placeholders, so these simulate
 * what the background price monitor would do.
 */
export const demoActions = {
  priceCheck() {
    const { checked, events, found } = useAppStore.getState().priceCheck();
    if (found > 0) {
      toast.success(`We found ${formatMoneyShort(found)} you can get back`, {
        description: `Checked ${checked} purchases just now.`,
      });
    } else {
      toast(`Checked ${checked} purchases`, {
        description: events[0]?.title ?? "No new savings this time. We'll keep watching.",
      });
    }
  },
  advanceDay() {
    const events = useAppStore.getState().advanceDay();
    const offset = useAppStore.getState().clockOffsetDays;
    toast(`Demo clock moved to +${offset} day${offset === 1 ? "" : "s"}`, {
      description: events[0]?.title ?? "No windows changed.",
    });
  },
  reset(mode: "sample" | "empty" = "sample") {
    useAppStore.getState().reset(mode);
    toast(mode === "sample" ? "Sample purchases restored" : "Started fresh", {
      description: mode === "sample" ? "Back to the original demo data." : "Add a purchase to start watching.",
    });
  },
};

/** Primary demo button with a menu for the rest. */
export function DemoControls({ className, compact }: { className?: string; compact?: boolean }) {
  const offset = useAppStore((s) => s.clockOffsetDays);
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button variant="outline" size={compact ? "sm" : "default"} onClick={demoActions.priceCheck}>
        <RefreshCwIcon /> Run price check
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size={compact ? "icon-sm" : "icon"} aria-label="More demo controls">
            <FlaskConicalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <div className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Demo controls
          </div>
          <DropdownMenuItem onSelect={demoActions.priceCheck}>
            <RefreshCwIcon /> Run price check
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={demoActions.advanceDay}>
            <CalendarClockIcon /> Skip ahead one day
            {offset > 0 && <span className="ml-auto text-xs text-muted-foreground">+{offset}d</span>}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => demoActions.reset("sample")}>
            <RotateCcwIcon /> Reset demo data
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Small "demo clock" indicator shown when time has been skipped ahead. */
export function DemoClockBadge({ className }: { className?: string }) {
  const offset = useAppStore((s) => s.clockOffsetDays);
  if (offset === 0) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning",
        className,
      )}
    >
      <CalendarClockIcon className="size-3" /> +{offset}d
    </span>
  );
}
