import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/composition/auth";

/** For pages: the signed-in user, or a redirect to sign in that comes back here. */
export async function requirePageUser(returnTo: string) {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
