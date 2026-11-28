import type { ReactNode } from "react";
import { TabletShell } from "@/screens/shells/tablet-shell";

/** Tablet tree. The proxy rewrites public URLs here based on the device. */
export default function Layout({ children }: { children: ReactNode }) {
  return <TabletShell>{children}</TabletShell>;
}
