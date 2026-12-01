import { NextResponse, type NextRequest } from "next/server";
import { LEGACY_GONE, LEGACY_REDIRECTS } from "./lib/legacy-urls";

const SESSION_COOKIE = "tt_session";

// Optimistic gate only: it checks that a session cookie exists. Every admin page and
// action still validates the session against the database before doing anything.
export function proxy(request: NextRequest) {
  // One address for search engines: www.travelersthoughts.com → travelersthoughts.com,
  // keeping the exact path (trailing slash included) and query string.
  const host = request.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.host = host.slice(4);
    url.port = "";
    return NextResponse.redirect(url, 301);
  }

  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/")) return legacy(request);

  const isLogin = pathname.startsWith("/admin/login");
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!isLogin && !hasSession) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    return NextResponse.redirect(new URL("/admin/login/", request.url));
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/** An agent asking for Markdown ahead of HTML (browsers always list text/html first). */
function wantsMarkdown(accept: string) {
  const md = accept.indexOf("text/markdown");
  const html = accept.indexOf("text/html");
  return md >= 0 && (html < 0 || md < html);
}

/**
 * Old addresses from lib/legacy-urls.ts (301 to their replacement, or 410 Gone), then
 * Markdown for agents that ask for it via Accept.
 */
function legacy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const target = LEGACY_REDIRECTS[path];
  if (target) return NextResponse.redirect(new URL(target, request.url), 301);
  if (LEGACY_GONE.has(path)) {
    return new NextResponse(GONE_HTML, {
      status: 410,
      headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" },
    });
  }
  if (wantsMarkdown(request.headers.get("accept") ?? "") && path !== "/md" && !path.startsWith("/md/")) {
    return NextResponse.rewrite(new URL(`/md${path === "/" ? "" : path}/`, request.url));
  }
  return NextResponse.next();
}

const GONE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page removed | Traveler's Thoughts</title><style>body{font-family:system-ui,sans-serif;background:#faf7f2;color:#1c1a16;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}a{color:#b4461e}</style></head><body><main><h1>This page has been removed</h1><p>Traveler's Thoughts now covers Sri Lanka only, so this older guide is no longer available.</p><p><a href="/">Browse our Sri Lanka travel guides</a></p></main></body></html>`;

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    { source: "/:path*", has: [{ type: "host", value: "www\\..*" }] },
    // Public pages, for the legacy list. Skips build assets and uploads.
    "/((?!_next/|uploads/|api/|admin).*)",
  ],
};
