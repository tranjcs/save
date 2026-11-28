import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemDetailRoute } from "@/screens/shared/item-detail";

export const metadata: Metadata = { title: "Purchase" };

export default function Page() {
  return (
    <Suspense>
      <ItemDetailRoute variant="mobile" />
    </Suspense>
  );
}
