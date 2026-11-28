import type { Metadata } from "next";
import { DesktopClaims } from "@/screens/desktop/pages";

export const metadata: Metadata = { title: "Claims" };

export default function Page() {
  return (
    <DesktopClaims />
  );
}
