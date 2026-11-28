"use client";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** A compact tab/filter control. Uses buttons with aria-pressed. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "default",
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "default" | "sm";
}) {
  return (
    <div role="group" className={cn("inline-flex items-center gap-1 rounded-full bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap text-muted-foreground transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
            size === "sm" ? "h-7 px-3 text-xs" : "h-8 px-3.5 text-[13px]",
            o.value === value ? "bg-card text-foreground shadow-sm" : "hover:text-foreground",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={cn("tabular text-[11px]", o.value === value ? "text-muted-foreground" : "opacity-70")}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
