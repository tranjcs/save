"use client";

import {
  CalendarClockIcon,
  ChevronLeftIcon,
  ClockIcon,
  FlaskConicalIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SettingsIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCanonicalPathname } from "@/lib/use-canonical-pathname";
import { Suspense, type ReactNode } from "react";
import { ClaimSheet } from "@/components/app/claim-sheet";
import { DemoClockBadge, demoActions } from "@/components/app/demo-controls";
import { DeviceSync } from "@/components/app/device-sync";
import { Logo } from "@/components/app/logo";
import { Toaster } from "@/components/app/toaster";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSummary, useUnreadCount } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "For You", icon: ShieldCheckIcon },
  { href: "/purchases", label: "Purchases", icon: ShoppingBagIcon },
  { href: "/activity", label: "Activity", icon: ClockIcon },
] as const;

/** Routes that show their own bottom action bar instead of the tab bar. */
function hidesTabBar(pathname: string) {
  return pathname === "/add" || /^\/purchases\/[^/]+$/.test(pathname);
}

export function MobileShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col">
      <div className="flex flex-1 flex-col">{children}</div>
      <Suspense fallback={null}>
        <TabBarSlot />
      </Suspense>
      <ClaimSheet side="bottom" />
      <Toaster position="top-center" />
      <DeviceSync current="mobile" />
    </div>
  );
}

/** Reads the pathname, so it renders after prerender (inside Suspense). */
function TabBarSlot() {
  const pathname = useCanonicalPathname();
  if (hidesTabBar(pathname)) return null;
  return (
    <>
      <div aria-hidden className="h-[calc(68px+env(safe-area-inset-bottom))] shrink-0" />
      <TabBar pathname={pathname} />
    </>
  );
}

function TabBar({ pathname }: { pathname: string }) {
  const summary = useSummary();
  const unread = useUnreadCount();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[520px] border-t border-border bg-card/95 pb-safe backdrop-blur"
    >
      <ul className="grid grid-cols-3">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/activity" && pathname === "/claims");
          const dot = href === "/" ? summary.opportunityCount > 0 : href === "/activity" ? unread > 0 : false;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                  active ? "text-primary-strong" : "text-muted-foreground",
                )}
              >
                <span className={cn("relative grid h-7 w-12 place-items-center rounded-full", active && "bg-primary-soft")}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                  {dot && <span className="absolute top-0.5 right-2.5 size-2 rounded-full bg-danger ring-2 ring-card" />}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Home header: demo menu · logo · settings (matches the mobile mockup). */
export function MobileHomeHeader() {
  return (
    <header className="sticky top-0 z-30 grid grid-cols-[1fr_auto_1fr] items-center bg-background/90 px-3 pt-safe backdrop-blur">
      <div className="flex h-14 items-center gap-1">
        <MobileDemoMenu />
        <DemoClockBadge />
      </div>
      <Logo />
      <div className="flex justify-end">
        <Link href="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-full text-foreground hover:bg-muted">
          <SettingsIcon className="size-5" />
        </Link>
      </div>
    </header>
  );
}

/** Sub-page header: back · title · optional action. */
export function MobilePageHeader({ title, back, action }: { title: string; back?: string | true; action?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 grid grid-cols-[3rem_1fr_3rem] items-center bg-background/90 px-2 pt-safe backdrop-blur">
      <div className="flex h-14 items-center">
        {back &&
          (back === true ? (
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
              aria-label="Back"
              className="grid size-10 place-items-center rounded-full hover:bg-muted"
            >
              <ChevronLeftIcon className="size-6" />
            </button>
          ) : (
            <Link href={back} aria-label="Back" className="grid size-10 place-items-center rounded-full hover:bg-muted">
              <ChevronLeftIcon className="size-6" />
            </Link>
          ))}
      </div>
      <h1 className="truncate text-center text-base font-semibold">{title}</h1>
      <div className="flex justify-end">{action}</div>
    </header>
  );
}

function MobileDemoMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Demo controls"
        className="grid size-10 place-items-center rounded-full text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <FlaskConicalIcon className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <div className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Demo controls
        </div>
        <DropdownMenuItem onSelect={demoActions.priceCheck}>
          <RefreshCwIcon /> Run price check
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={demoActions.advanceDay}>
          <CalendarClockIcon /> Skip ahead one day
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => demoActions.reset("sample")}>
          <RotateCcwIcon /> Reset demo data
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
