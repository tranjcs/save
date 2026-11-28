"use client";

import {
  ClockIcon,
  EyeIcon,
  HourglassIcon,
  LayoutGridIcon,
  PlusIcon,
  ReceiptTextIcon,
  SettingsIcon,
  ShoppingBagIcon,
  TrendingDownIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCanonicalPathname } from "@/lib/use-canonical-pathname";
import { Suspense, type ReactNode } from "react";
import { ClaimSheet } from "@/components/app/claim-sheet";
import { DemoClockBadge, DemoControls } from "@/components/app/demo-controls";
import { DeviceSync } from "@/components/app/device-sync";
import { Logo } from "@/components/app/logo";
import { NotificationBell } from "@/components/app/notification-bell";
import { Toaster } from "@/components/app/toaster";
import { Button } from "@/components/ui/button";
import { useReady, useSummary, useUnreadCount } from "@/lib/store";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: "opportunities" | "watching" | "claims" | "unread";
  match: (path: string, filter: string | null) => boolean;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutGridIcon, match: (p) => p === "/" },
  {
    href: "/purchases",
    label: "Purchases",
    icon: ShoppingBagIcon,
    match: (p, f) => p.startsWith("/purchases") && !f,
  },
  {
    href: "/purchases?filter=drops",
    label: "Price drops",
    icon: TrendingDownIcon,
    count: "opportunities",
    match: (p, f) => p === "/purchases" && f === "drops",
  },
  {
    href: "/purchases?filter=watching",
    label: "Watching",
    icon: EyeIcon,
    count: "watching",
    match: (p, f) => p === "/purchases" && f === "watching",
  },
  { href: "/claims", label: "Claims", icon: ReceiptTextIcon, count: "claims", match: (p) => p === "/claims" },
  {
    href: "/purchases?filter=expired",
    label: "Expired",
    icon: HourglassIcon,
    match: (p, f) => p === "/purchases" && f === "expired",
  },
  { href: "/activity", label: "Activity", icon: ClockIcon, count: "unread", match: (p) => p === "/activity" },
];

export function DesktopShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col border-r border-border bg-card px-3 py-5">
        <Link href="/" className="px-3">
          <Logo size="lg" />
        </Link>
        <Suspense fallback={<nav className="mt-7 flex-1" />}>
          <SideNav />
        </Suspense>
        <Button asChild size="lg" className="mt-4 w-full">
          <Link href="/add">
            <PlusIcon /> Add a purchase
          </Link>
        </Button>
        <Link
          href="/settings"
          className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <SettingsIcon className="size-4" /> Settings
        </Link>
        <p className="mt-2 px-3 text-[11px] leading-snug text-muted-foreground">
          Demo · no account · data stays in this browser
        </p>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
      <ClaimSheet side="right" />
      <Toaster position="bottom-right" />
      <DeviceSync current="desktop" />
    </div>
  );
}

function SideNav() {
  const pathname = useCanonicalPathname();
  const filter = useSearchParams().get("filter");
  const summary = useSummary();
  const unread = useUnreadCount();
  const ready = useReady();
  const counts = {
    opportunities: summary.opportunityCount,
    watching: summary.watchingCount,
    claims: summary.claimCount,
    unread,
  };
  return (
    <nav aria-label="Main" className="mt-7 flex-1 space-y-0.5">
      {NAV.map((item) => {
        const active = item.match(pathname, filter);
        const count = item.count && ready ? counts[item.count] : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              active ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="size-[18px]" />
            <span className="flex-1">{item.label}</span>
            {count > 0 && (
              <span
                className={cn(
                  "tabular grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold",
                  item.count === "opportunities" || item.count === "unread"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Page header for desktop and tablet: title on the left, demo + bell on the right. */
export function PageHeader({
  title,
  subtitle,
  children,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <DemoClockBadge />
        <DemoControls />
        <NotificationBell />
      </div>
    </header>
  );
}
