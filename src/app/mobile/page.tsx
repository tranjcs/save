import type { Metadata } from "next";
import { MobileHome } from "@/screens/mobile/home";

export const metadata: Metadata = { title: "For you" };

export default function Page() {
  return (
    <MobileHome />
  );
}
