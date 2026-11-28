"use client";

import { BellIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAppStore, useUnreadCount } from "@/lib/store";
import { ActivityFeed } from "./activity-feed";

export function NotificationBell() {
  const unread = useUnreadCount();
  const markSeen = useAppStore((s) => s.markActivitySeen);
  return (
    <Popover onOpenChange={(open) => !open && markSeen()}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Activity, ${unread} new` : "Activity"} className="relative">
          <BellIcon className="size-5" />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] leading-4 font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Activity</p>
          <PopoverClose asChild>
            <Link href="/activity" className="text-xs font-medium text-primary-strong hover:underline">
              View all
            </Link>
          </PopoverClose>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          <ActivityFeed limit={8} dense />
        </div>
      </PopoverContent>
    </Popover>
  );
}
