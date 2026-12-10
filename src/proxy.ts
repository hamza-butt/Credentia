import type { NextRequest } from "next/server";
import { refreshSession } from "@/infrastructure/supabase/proxy-session";

export function proxy(request: NextRequest) {
  return refreshSession(request);
}

export const config = {
  // Pages only. API routes refresh their own session, and are excluded so large PDF uploads skip the proxy body limit.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|demo/|design/|.*\\.(?:svg|png|jpg|jpeg|webp|pdf)$).*)"],
};
