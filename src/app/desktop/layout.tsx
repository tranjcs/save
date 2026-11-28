import type { ReactNode } from "react";
import { DesktopShell } from "@/screens/shells/desktop-shell";

/** Desktop tree. The proxy rewrites public URLs here based on the device. */
export default function Layout({ children }: { children: ReactNode }) {
  return <DesktopShell>{children}</DesktopShell>;
}
