import type { Metadata } from "next";
import { DesktopActivity } from "@/screens/desktop/pages";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return (
    <DesktopActivity />
  );
}
