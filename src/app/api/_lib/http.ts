import { unstable_rethrow } from "next/navigation";
import { type NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionUser, type SessionUser } from "@/composition/auth";
import { DomainError } from "@/domain/errors/domain-error";

// The one place where errors become HTTP responses: { error: { code, message } }.

class Unauthenticated extends Error {}

const STATUS: Record<string, number> = {
  invalid_input: 400,
  forbidden: 403,
  organisation_not_verified: 403,
  not_found: 404,
  invalid_state: 409,
  integrity_error: 500,
};

export function errorJson(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function toErrorResponse(error: unknown) {
  if (error instanceof ZodError) return errorJson(400, "invalid_input", error.issues[0]?.message ?? "Invalid request.");
  if (error instanceof Unauthenticated) return errorJson(401, "unauthenticated", "Sign in to continue.");
  if (error instanceof DomainError) return errorJson(STATUS[error.code] ?? 400, error.code, error.message);
  console.error(error);
  return errorJson(500, "internal_error", "Something went wrong on our side. Try again.");
}

/** Wraps a route handler: same-origin check on writes, and every thrown error mapped by toErrorResponse. */
export function route<Context>(handler: (request: NextRequest, context: Context) => Promise<Response>) {
  return async (request: NextRequest, context: Context) => {
    try {
      if (request.method !== "GET" && !isSameOrigin(request)) {
        return errorJson(403, "forbidden", "Requests from other sites are not accepted.");
      }
      return await handler(request, context);
    } catch (error) {
      unstable_rethrow(error); // Next's own signals (e.g. "this GET is dynamic" at build time) are not our errors.
      return toErrorResponse(error);
    }
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Unauthenticated();
  return user;
}

export const ok = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Cookie-authenticated writes must come from our own pages (CSRF). Browsers always send Origin on POST.
function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
