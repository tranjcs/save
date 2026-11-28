import type { Metadata } from "next";
import { AddPurchaseScreen } from "@/screens/shared/add-purchase";

export const metadata: Metadata = { title: "Add a purchase" };

export default function Page() {
  return (
    <AddPurchaseScreen variant="mobile" />
  );
}
