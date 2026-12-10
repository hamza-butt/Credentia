import type { ReactNode } from "react";
import { statuses, toneClasses } from "@/components/features/status-badge";
import { cn } from "@/lib/utils";

export type Result = "verified" | "not_genuine" | "revoked" | "expired" | "cancelled";

const headings: Record<Result, string> = {
  verified: "Verified",
  not_genuine: "Not genuine",
  revoked: "Revoked",
  expired: "URL expired",
  cancelled: "URL cancelled",
};

/**
 * The verdict for one document: icon, one word, one sentence, then the checks (children).
 * On a phone it fills the first screen.
 */
export function ResultBanner({
  result,
  sentence,
  children,
  footer,
  className,
}: {
  result: Result;
  sentence: string;
  /** Usually the CheckList. */
  children?: ReactNode;
  /** Usually the TrustStrip. */
  footer?: ReactNode;
  className?: string;
}) {
  const { icon: Icon, tone } = statuses[result];
  const colours = toneClasses[tone];
  return (
    <section
      aria-label={`Result: ${headings[result]}`}
      data-result={result}
      className={cn(
        "flex animate-rise-in flex-col overflow-hidden rounded-2xl border border-line bg-surface max-sm:min-h-[calc(100svh-5rem)]",
        className,
      )}
    >
      <div className={cn("flex flex-col justify-center gap-4 px-6 py-8 max-sm:flex-1 sm:flex-row sm:items-center sm:justify-start sm:gap-6 sm:px-8", colours.tint)}>
        <span className={cn("grid size-16 shrink-0 place-items-center rounded-full bg-surface", colours.text)}>
          <Icon aria-hidden className="size-9" />
        </span>
        <div className="grid gap-1">
          <h2 className={cn("text-2xl font-semibold sm:text-3xl", colours.text)}>{headings[result]}</h2>
          <p className="max-w-prose text-base text-ink">{sentence}</p>
        </div>
      </div>
      {children && <div className="px-6 py-6 sm:px-8">{children}</div>}
      {footer && <div className="border-t border-line px-6 py-3 sm:px-8">{footer}</div>}
    </section>
  );
}
