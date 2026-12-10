import { type ReactNode, Suspense } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { SiteHeader } from "@/components/layout/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Header (with the account menu) plus a centred content column (max 1120 px). */
export function PageShell({
  children,
  account = true,
  className,
}: {
  children: ReactNode;
  /** Show the account menu (it reads the session). Off for public, static pages. */
  account?: boolean;
  className?: string;
}) {
  return (
    <>
      <SiteHeader>
        {account && (
          <Suspense fallback={<Skeleton className="h-9 w-40" />}>
            <AccountMenu />
          </Suspense>
        )}
      </SiteHeader>
      <main className={cn("mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 sm:py-12", className)}>
        {children}
      </main>
    </>
  );
}
