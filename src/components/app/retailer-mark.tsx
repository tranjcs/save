import type { Retailer } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/** A neutral monogram for a (fictional) retailer. */
export function RetailerMark({ retailer, className }: { retailer: Retailer; className?: string }) {
  return (
    <span
      title={retailer.name}
      className={cn(
        "inline-grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-bold text-white",
        className,
      )}
      style={{ backgroundColor: retailer.color }}
    >
      {retailer.initials}
    </span>
  );
}
