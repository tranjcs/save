import type { Metadata } from "next";
import { Suspense } from "react";
import { DesktopPurchases } from "@/screens/desktop/pages";

export const metadata: Metadata = { title: "Purchases" };

export default function Page() {
  return (
    <Suspense>
      <DesktopPurchases />
    </Suspense>
  );
}
