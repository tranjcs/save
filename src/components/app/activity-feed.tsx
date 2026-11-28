"use client";

import {
  BadgeCheckIcon,
  BanIcon,
  BellRingIcon,
  CircleDollarSignIcon,
  ClockIcon,
  EyeIcon,
  HelpCircleIcon,
  PlusIcon,
  SendIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  XCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { calendarDaysBetween, formatDate, formatTime, toISODate } from "@/lib/domain/dates";
import type { ActivityEvent, ActivityKind } from "@/lib/domain/types";
import { useAppStore, useNow } from "@/lib/store";
import { cn } from "@/lib/utils";

const ICON: Record<ActivityKind, { icon: typeof BellRingIcon; tone: string }> = {
  opportunity_found: { icon: CircleDollarSignIcon, tone: "bg-primary-soft text-primary-strong" },
  price_dropped: { icon: TrendingDownIcon, tone: "bg-primary-soft text-primary-strong" },
  price_drop_unverified: { icon: HelpCircleIcon, tone: "bg-warning-soft text-warning" },
  price_drop_not_eligible: { icon: BanIcon, tone: "bg-muted text-muted-foreground" },
  price_recovered: { icon: TrendingUpIcon, tone: "bg-muted text-muted-foreground" },
  window_closing: { icon: ClockIcon, tone: "bg-danger-soft text-danger" },
  window_closed: { icon: ClockIcon, tone: "bg-muted text-muted-foreground" },
  claim_ready: { icon: BellRingIcon, tone: "bg-info-soft text-info" },
  claim_submitted: { icon: SendIcon, tone: "bg-info-soft text-info" },
  claim_approved: { icon: BadgeCheckIcon, tone: "bg-primary-soft text-primary-strong" },
  claim_denied: { icon: XCircleIcon, tone: "bg-danger-soft text-danger" },
  recovered: { icon: CircleDollarSignIcon, tone: "bg-primary text-primary-foreground" },
  purchase_added: { icon: PlusIcon, tone: "bg-muted text-foreground" },
  check_quiet: { icon: EyeIcon, tone: "bg-muted text-muted-foreground" },
};

function dayLabel(at: string, now: Date): string {
  const diff = calendarDaysBetween(toISODate(new Date(at)), now);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return formatDate(at, { year: false });
}

export function ActivityIcon({ kind, className }: { kind: ActivityKind; className?: string }) {
  const { icon: Icon, tone } = ICON[kind];
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", tone, className)}>
      <Icon className="size-4" />
    </span>
  );
}

export function ActivityRow({ event, dense }: { event: ActivityEvent; dense?: boolean }) {
  const content = (
    <>
      <ActivityIcon kind={event.kind} className={dense ? "size-8" : undefined} />
      <div className="min-w-0 flex-1">
        <p className={cn("font-medium", dense ? "text-[13px]" : "text-sm")}>{event.title}</p>
        {event.detail && <p className="truncate text-xs text-muted-foreground">{event.detail}</p>}
      </div>
      <span className="shrink-0 text-[11px] text-muted-foreground">{formatTime(event.at)}</span>
    </>
  );
  const cls = cn("flex items-center gap-3 rounded-xl", dense ? "px-2 py-2" : "px-3 py-2.5");
  return event.itemId ? (
    <Link href={`/purchases/${event.itemId}`} className={cn(cls, "transition-colors hover:bg-muted")}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}

export function ActivityFeed({ limit, dense }: { limit?: number; dense?: boolean }) {
  const activity = useAppStore((s) => s.activity);
  const now = useNow();
  const events = limit ? activity.slice(0, limit) : activity;

  if (events.length === 0) {
    return <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nothing yet. We&apos;ll post here when we find money.</p>;
  }

  const groups: { label: string; events: ActivityEvent[] }[] = [];
  for (const e of events) {
    const label = dayLabel(e.at, now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.events.push(e);
    else groups.push({ label, events: [e] });
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h3>
          <div className="space-y-0.5">
            {g.events.map((e) => (
              <ActivityRow key={e.id} event={e} dense={dense} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
