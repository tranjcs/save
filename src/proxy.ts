import { NextResponse, userAgent, type NextRequest } from "next/server";
import { deviceFromUserAgent, isDevice, VIEW_LOCK_COOKIE, VIEWPORT_COOKIE, type Device } from "@/lib/device";

const YEAR = 60 * 60 * 24 * 365;

/**
 * Device-based routing. Every page exists three times — app/mobile,
 * app/tablet and app/desktop — and this proxy silently rewrites the public
 * URL (/, /purchases, …) to the right tree. URLs never show the device.
 *
 * Precedence: explicit choice (cookie or ?view=) → measured viewport cookie
 * → user agent.
 */
export function proxy(request: NextRequest) {
  const { nextUrl } = request;
  const [, first] = nextUrl.pathname.split("/");

  // Internal trees are not public URLs.
  if (isDevice(first)) {
    const url = nextUrl.clone();
    url.pathname = nextUrl.pathname.slice(first.length + 1) || "/";
    return NextResponse.redirect(url);
  }

  // ?view=mobile|tablet|desktop pins a view; ?view=auto clears it.
  const view = nextUrl.searchParams.get("view");
  if (view && (isDevice(view) || view === "auto")) {
    const url = nextUrl.clone();
    url.searchParams.delete("view");
    const res = NextResponse.redirect(url);
    if (view === "auto") res.cookies.delete(VIEW_LOCK_COOKIE);
    else res.cookies.set(VIEW_LOCK_COOKIE, view, { path: "/", maxAge: YEAR, sameSite: "lax" });
    return res;
  }

  const locked = request.cookies.get(VIEW_LOCK_COOKIE)?.value;
  const measured = request.cookies.get(VIEWPORT_COOKIE)?.value;
  const device: Device = isDevice(locked)
    ? locked
    : isDevice(measured)
      ? measured
      : deviceFromUserAgent(userAgent(request).device.type);

  const url = nextUrl.clone();
  url.pathname = `/${device}${nextUrl.pathname === "/" ? "" : nextUrl.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon|apple-icon|manifest|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
