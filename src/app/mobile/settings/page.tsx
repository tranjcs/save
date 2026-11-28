import type { Metadata } from "next";
import { SettingsScreen } from "@/screens/shared/settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <SettingsScreen variant="mobile" current="mobile" />
  );
}
