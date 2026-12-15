import { NextResponse, type NextRequest } from "next/server";
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/ps") || pathname.startsWith("/en") || pathname.startsWith("/api") ||
      pathname.startsWith("/app-icon") || pathname.startsWith("/manifest") || pathname.includes("."))
    return NextResponse.next();
  const saved = req.cookies.get("ap_locale")?.value;
  const url = req.nextUrl.clone();
  url.pathname = `/${saved === "en" ? "en" : "ps"}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
