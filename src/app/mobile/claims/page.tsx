import type { Metadata } from "next";
import { MobileActivity } from "@/screens/mobile/activity";

export const metadata: Metadata = { title: "Claims" };

export default function Page() {
  return (
    <MobileActivity initialTab="claims" />
  );
}
