import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSessionUser } from "@/composition/auth";

/** Signed-in name with Sign out, or a Sign in link. Reads the session, so render it inside <Suspense>. */
export async function AccountMenu() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
        <LogIn /> Sign in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right leading-tight sm:block">
        <p className="text-sm font-medium text-ink">{user.name}</p>
        <p className="text-xs text-slate">{user.email}</p>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" size="lg">
          <LogOut /> Sign out
        </Button>
      </form>
    </div>
  );
}
