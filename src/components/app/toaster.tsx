"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster({ position }: { position: "top-center" | "bottom-right" | "bottom-center" }) {
  return (
    <Sonner
      position={position}
      theme="system"
      offset={position === "top-center" ? 12 : 20}
      mobileOffset={{ top: 12, left: 12, right: 12, bottom: 84 }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border !border-border !bg-card !text-card-foreground !shadow-float !font-sans !gap-2",
          title: "!text-sm !font-semibold",
          description: "!text-xs !text-muted-foreground",
          actionButton: "!rounded-full !bg-primary !text-primary-foreground !font-semibold !px-3",
          success: "[&_[data-icon]]:!text-primary",
        },
      }}
    />
  );
}
