import type { Metadata } from "next";
import { Suspense } from "react";
import { MobilePurchases } from "@/screens/mobile/purchases";

export const metadata: Metadata = { title: "Purchases" };

export default function Page() {
  return (
    <Suspense>
      <MobilePurchases />
    </Suspense>
  );
}
