import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const set = req.nextUrl.searchParams.get("set") ?? "alle";
  const back = req.nextUrl.searchParams.get("terug") ?? "/";
  const url = req.nextUrl.clone();
  url.pathname = back.startsWith("/") ? back : "/";
  url.search = "";
  const res = NextResponse.redirect(url);
  res.cookies.set("merk", ["firm24", "ligo"].includes(set) ? set : "alle", {
    path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax",
  });
  return res;
}
