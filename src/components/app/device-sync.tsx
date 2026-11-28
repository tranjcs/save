"use client";

import { useEffect } from "react";
import { deviceFromViewport, VIEW_LOCK_COOKIE, VIEWPORT_COOKIE, type Device } from "@/lib/device";

const RELOAD_GUARD = "save-device-reload";

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.split("=")[1];
}

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * The server picks a layout from the user agent. This corrects it from the
 * real viewport (iPadOS pretends to be a Mac, desktop windows get resized,
 * phones rotate) by storing the measured class and reloading once.
 */
export function DeviceSync({ current }: { current: Device }) {
  useEffect(() => {
    if (readCookie(VIEW_LOCK_COOKIE)) return; // user pinned a view

    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      const measured = deviceFromViewport(
        window.innerWidth,
        window.innerHeight,
        window.matchMedia("(pointer: coarse)").matches,
      );
      if (readCookie(VIEWPORT_COOKIE) !== measured) writeCookie(VIEWPORT_COOKIE, measured);
      if (measured === current) return;
      // Avoid reload loops if cookies are blocked.
      const guard = sessionStorage.getItem(RELOAD_GUARD);
      const now = Date.now();
      if (guard) {
        const [target, at] = guard.split(":");
        if (target === measured && now - Number(at) < 10_000) return;
      }
      sessionStorage.setItem(RELOAD_GUARD, `${measured}:${now}`);
      window.location.reload();
    };

    check();
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(check, 400);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [current]);

  return null;
}

/** Pin a view (or go back to automatic) and reload into it. */
export function setViewPreference(view: Device | "auto") {
  if (view === "auto") {
    document.cookie = `${VIEW_LOCK_COOKIE}=; path=/; max-age=0`;
  } else {
    writeCookie(VIEW_LOCK_COOKIE, view);
  }
  sessionStorage.removeItem(RELOAD_GUARD);
  window.location.reload();
}

export function getViewPreference(): Device | "auto" {
  const v = readCookie(VIEW_LOCK_COOKIE);
  return v === "mobile" || v === "tablet" || v === "desktop" ? v : "auto";
}
