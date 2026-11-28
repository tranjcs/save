import type { Metadata } from "next";
import { DesktopOverview } from "@/screens/desktop/overview";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return (
    <DesktopOverview />
  );
}
