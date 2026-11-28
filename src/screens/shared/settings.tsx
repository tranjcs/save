"use client";

import { CalendarClockIcon, EraserIcon, MonitorIcon, RefreshCwIcon, RotateCcwIcon, SmartphoneIcon, TabletIcon, WandSparklesIcon } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { demoActions } from "@/components/app/demo-controls";
import { getViewPreference, setViewPreference } from "@/components/app/device-sync";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Device } from "@/lib/device";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "../shells/mobile-shell";
import { PageHeader } from "../shells/desktop-shell";

const VIEWS: { value: Device | "auto"; label: string; icon: typeof MonitorIcon }[] = [
  { value: "auto", label: "Automatic", icon: WandSparklesIcon },
  { value: "mobile", label: "Phone", icon: SmartphoneIcon },
  { value: "tablet", label: "Tablet", icon: TabletIcon },
  { value: "desktop", label: "Desktop", icon: MonitorIcon },
];

const noop = () => () => {};

export function SettingsScreen({ variant, current }: { variant: "mobile" | "wide"; current: Device }) {
  const body = <SettingsBody current={current} />;
  return variant === "mobile" ? (
    <>
      <MobilePageHeader title="Settings" back />
      <div className="px-4 pb-10">{body}</div>
    </>
  ) : (
    <div className="mx-auto max-w-3xl space-y-6 p-6 lg:p-8">
      <PageHeader title="Settings" />
      {body}
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function SettingsBody({ current }: { current: Device }) {
  const pref = useSyncExternalStore(noop, getViewPreference, () => "auto" as const);
  const offset = useAppStore((s) => s.clockOffsetDays);
  const count = useAppStore((s) => s.items.length);

  return (
    <div className="space-y-4">
      <Section
        title="Layout"
        description={`Save picks a layout for your device. You're on the ${current} layout.`}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              aria-pressed={pref === v.value}
              onClick={() => setViewPreference(v.value)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-colors",
                pref === v.value ? "border-primary bg-primary-soft text-primary-strong" : "border-border hover:bg-muted",
              )}
            >
              <v.icon className="size-5" />
              {v.label}
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="Demo"
        description="Prices here are placeholders. These controls simulate what the price monitor does in the background."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={demoActions.priceCheck}>
            <RefreshCwIcon /> Run price check
          </Button>
          <Button variant="outline" onClick={demoActions.advanceDay}>
            <CalendarClockIcon /> Skip ahead one day{offset > 0 ? ` (+${offset}d)` : ""}
          </Button>
          <Button variant="outline" onClick={() => demoActions.reset("sample")}>
            <RotateCcwIcon /> Restore sample purchases
          </Button>
          <Button variant="danger" onClick={() => demoActions.reset("empty")}>
            <EraserIcon /> Start empty
          </Button>
        </div>
      </Section>

      <Section title="Privacy">
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>No account and no login. Nothing about you is collected.</li>
          <li>
            Your {count} {count === 1 ? "purchase is" : "purchases are"} saved only in this browser. Clearing site data
            removes them.
          </li>
          <li>We keep the minimum: store, product, date, price, order number and claim status. Never payment details.</li>
        </ul>
      </Section>

      <Section title="About this demo">
        <p className="text-sm text-muted-foreground">
          Retailers, products and policies are fictional examples. Potential savings are never guaranteed; a retailer
          confirms the final amount.
        </p>
      </Section>
    </div>
  );
}
