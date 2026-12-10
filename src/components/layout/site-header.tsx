import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";

/** Top bar: logo on the left, page-specific actions (account, sign out) on the right. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        {children && <div className="flex items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}
