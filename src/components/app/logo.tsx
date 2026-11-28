import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)}>
      <path
        d="M12 2.5 4.5 5.4v5.8c0 4.7 3.1 8.8 7.5 10.3 4.4-1.5 7.5-5.6 7.5-10.3V5.4L12 2.5Z"
        fill="var(--primary)"
      />
      <path
        d="m8.6 12.1 2.4 2.4 4.6-4.8"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ className, size = "default" }: { className?: string; size?: "default" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-bold tracking-tight", className)}>
      <LogoMark className={size === "lg" ? "size-7" : "size-6"} />
      <span className={size === "lg" ? "text-xl" : "text-lg"}>
        save<span className="text-primary">.</span>
      </span>
    </span>
  );
}
