"use client";

import { ClockIcon, PlusIcon, ReceiptTextIcon, SettingsIcon, ShieldCheckIcon, ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { useCanonicalPathname } from "@/lib/use-canonical-pathname";
import { Suspense, type ReactNode } from "react";
import { ClaimSheet } from "@/components/app/claim-sheet";
import { DeviceSync } from "@/components/app/device-sync";
import { LogoMark } from "@/components/app/logo";
import { Toaster } from "@/components/app/toaster";
import { useReady, useSummary, useUnreadCount } from "@/lib/store";
import { cn } from "@/lib/utils";

const RAIL = [
  { href: "/", label: "For You", icon: ShieldCheckIcon, key: "home" },
  { href: "/purchases", label: "Purchases", icon: ShoppingBagIcon, key: "purchases" },
  { href: "/claims", label: "Claims", icon: ReceiptTextIcon, key: "claims" },
  { href: "/activity", label: "Activity", icon: ClockIcon, key: "activity" },
] as const;

/** Tablet: touch-first navigation rail + roomy content area. */
export function TabletShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <nav
        aria-label="Main"
        className="sticky top-0 flex h-dvh w-[88px] shrink-0 flex-col items-center border-r border-border bg-card py-4 pt-safe"
      >
        <Link href="/" aria-label="Save home" className="mb-5 grid size-11 place-items-center">
          <LogoMark className="size-8" />
        </Link>
        <Suspense fallback={<div className="flex-1" />}>
          <RailLinks />
        </Suspense>
      </nav>
      <main className="min-w-0 flex-1">{children}</main>
      <ClaimSheet side="right" />
      <Toaster position="bottom-center" />
      <DeviceSync current="tablet" />
    </div>
  );
}

/** Reads the pathname, so it renders after prerender (inside Suspense). */
function RailLinks() {
  const pathname = useCanonicalPathname();
  const summary = useSummary();
  const unread = useUnreadCount();
  const ready = useReady();
  const badge: Record<string, number> = {
    home: summary.opportunityCount,
    claims: summary.claimCount,
    activity: unread,
  };
  return (
    <>
      <ul className="flex flex-1 flex-col items-center gap-1">
        {RAIL.map(({ href, label, icon: Icon, key }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          const count = ready ? (badge[key] ?? 0) : 0;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-semibold",
                  active ? "text-primary-strong" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("relative grid h-8 w-14 place-items-center rounded-full", active && "bg-primary-soft")}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                  {count > 0 && (
                    <span className="tabular absolute -top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-card">
                      {count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col items-center gap-2">
        <Link
          href="/add"
          aria-label="Add a purchase"
          className={cn(
            "grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-card",
            pathname === "/add" && "ring-4 ring-primary-soft",
          )}
        >
          <PlusIcon className="size-6" />
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className={cn(
            "grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-muted",
            pathname === "/settings" && "bg-primary-soft text-primary-strong",
          )}
        >
          <SettingsIcon className="size-5" />
        </Link>
      </div>
    </>
  );
}
