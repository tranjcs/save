import type { Metadata } from "next";
import { TabletHome } from "@/screens/tablet/home";

export const metadata: Metadata = { title: "For you" };

export default function Page() {
  return (
    <TabletHome />
  );
}
