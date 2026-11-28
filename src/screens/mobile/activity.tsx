"use client";

import { useEffect, useState } from "react";
import { ActivityFeed } from "@/components/app/activity-feed";
import { Ready } from "@/components/app/ready";
import { Segmented } from "@/components/ui/segmented";
import { useAppStore } from "@/lib/store";
import { MobilePageHeader } from "../shells/mobile-shell";
import { ClaimsSections, ClaimTotals, useClaimViews } from "../shared/claims";

export function MobileActivity({ initialTab = "updates" }: { initialTab?: "updates" | "claims" }) {
  const [tab, setTab] = useState<"updates" | "claims">(initialTab);
  return (
    <>
      <MobilePageHeader title={tab === "claims" ? "Claims" : "Activity"} />
      <Ready>
        <Body tab={tab} setTab={setTab} />
      </Ready>
    </>
  );
}

function Body({ tab, setTab }: { tab: "updates" | "claims"; setTab: (t: "updates" | "claims") => void }) {
  const markSeen = useAppStore((s) => s.markActivitySeen);
  const { active } = useClaimViews();
  useEffect(() => {
    markSeen();
  }, [markSeen]);

  return (
    <div className="space-y-4 px-4 pb-6">
      <ClaimTotals />
      <Segmented
        className="flex w-full [&>button]:flex-1 [&>button]:justify-center"
        value={tab}
        onChange={setTab}
        options={[
          { value: "updates", label: "Updates" },
          { value: "claims", label: "Claims", count: active.length },
        ]}
      />
      {tab === "updates" ? (
        <div className="-mx-1">
          <ActivityFeed />
        </div>
      ) : (
        <ClaimsSections />
      )}
    </div>
  );
}
