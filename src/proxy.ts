import {NextResponse, type NextRequest} from "next/server"

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers)
  const path = request.nextUrl.pathname
  headers.set("x-blog-language", path === "/en" || path.startsWith("/en/") ? "en" : "ko")
  return NextResponse.next({request: {headers}})
}

export const config = {matcher: ["/((?!api|_next|.*\\..*).*)"]}
