import type { ReactNode } from "react";
import { MobileShell } from "@/screens/shells/mobile-shell";

/** Mobile tree. The proxy rewrites public URLs here based on the device. */
export default function Layout({ children }: { children: ReactNode }) {
  return <MobileShell>{children}</MobileShell>;
}
