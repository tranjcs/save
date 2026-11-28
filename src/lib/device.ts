/**
 * Device classes and how we pick one. Shared by the proxy (server) and the
 * client-side viewport check, so it must stay free of browser/server imports.
 */
export const DEVICES = ["mobile", "tablet", "desktop"] as const;
export type Device = (typeof DEVICES)[number];

/** Set by the client after measuring the viewport (auto mode). */
export const VIEWPORT_COOKIE = "save-viewport";
/** Set when the user picks a view explicitly (Settings or ?view=). */
export const VIEW_LOCK_COOKIE = "save-view";

export function isDevice(value: unknown): value is Device {
  return typeof value === "string" && (DEVICES as readonly string[]).includes(value);
}

/** Map `userAgent(request).device.type` to a device class. */
export function deviceFromUserAgent(type: string | undefined): Device {
  if (type === "mobile" || type === "wearable") return "mobile";
  if (type === "tablet") return "tablet";
  return "desktop";
}

/**
 * Viewport-based class, used to correct the user-agent guess (e.g. iPadOS
 * reports a desktop user agent; a narrow desktop window should get the
 * tablet layout; a phone in landscape stays on mobile).
 */
export function deviceFromViewport(width: number, height: number, coarsePointer: boolean): Device {
  if (width < 640 || Math.min(width, height) < 500) return "mobile";
  if (width < 1024) return "tablet";
  if (coarsePointer && width <= 1366) return "tablet";
  return "desktop";
}
