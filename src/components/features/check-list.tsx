import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type CheckItem = {
  label: string;
  /** One short line: why it passed or failed. */
  detail?: string;
  /** null = not run, because an earlier check made it meaningless. */
  passed: boolean | null;
};

/** The verification checks as a vertical list; ticks appear one after another (80 ms stagger). */
export function CheckList({ checks, className }: { checks: CheckItem[]; className?: string }) {
  return (
    <ol className={cn("grid gap-4", className)}>
      {checks.map((check, i) => {
        const Icon = check.passed === null ? Minus : check.passed ? Check : X;
        return (
          <li key={check.label} className="flex gap-3" data-passed={String(check.passed)}>
            <span
              style={{ animationDelay: `${i * 80}ms` }}
              className={cn(
                "mt-0.5 grid size-6 shrink-0 animate-tick-in place-items-center rounded-full",
                check.passed === null && "bg-expired-tint text-expired",
                check.passed === true && "bg-verified text-white",
                check.passed === false && "bg-not-genuine text-white",
              )}
            >
              <Icon aria-hidden className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-base font-medium text-ink">
                {check.label}
                <span className="sr-only">
                  {check.passed === null ? ": not checked" : check.passed ? ": passed" : ": failed"}
                </span>
              </p>
              {check.detail && <p className="text-sm text-slate">{check.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
