"use client";

import { usePathname } from "next/navigation";

const DEVICE_PREFIX = /^\/(mobile|tablet|desktop)(?=\/|$)/;

/** Strip the internal device prefix (e.g. "/mobile/add" → "/add"). */
export function canonicalPath(pathname: string): string {
  return pathname.replace(DEVICE_PREFIX, "") || "/";
}

/**
 * The public pathname. Static pages are prerendered at their internal path
 * (/mobile/add) while the browser shows /add; normalizing keeps server and
 * client renders identical.
 */
export function useCanonicalPathname(): string {
  return canonicalPath(usePathname());
}
