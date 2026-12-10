import { type NextRequest, NextResponse } from "next/server";
import { homePathFor } from "@/application/get-account";
import { exchangeCodeForSession, getSessionUser } from "@/composition/auth";
import { getContainer } from "@/composition/container";

/** Lands here from the confirmation email or Google: start the session, then go to the account's home. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code || !(await exchangeCodeForSession(code))) {
    return NextResponse.redirect(new URL("/login?error=confirm", request.url));
  }
  const user = await getSessionUser();
  const home = user ? homePathFor(await getContainer().getAccount({ userId: user.id })) : "/login";
  return NextResponse.redirect(new URL(home, request.url));
}
