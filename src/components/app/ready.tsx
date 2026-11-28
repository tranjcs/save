"use client";

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useReady } from "@/lib/store";

/** Data lives in this browser, so screens render after it has loaded. */
export function Ready({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const ready = useReady();
  if (!ready) return <>{fallback ?? <DefaultSkeleton />}</>;
  return <>{children}</>;
}

function DefaultSkeleton() {
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
