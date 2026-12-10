import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const ISSUE_STEPS = ["Stamping", "Signing", "Encrypting", "Delivered"] as const;

/** Step indicator for issuing. `current` = index of the step in progress; ISSUE_STEPS.length = all done. */
export function IssueProgress({ current }: { current: number }) {
  return (
    <ol className="grid gap-3" aria-label="Issuing progress">
      {ISSUE_STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full transition-colors duration-200",
                done ? "bg-verified text-white" : active ? "bg-brand-tint text-brand" : "bg-canvas text-slate",
              )}
            >
              {done ? <Check aria-hidden className="size-4 animate-tick-in" /> : active ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <span className="text-xs font-semibold">{i + 1}</span>}
            </span>
            <span className={cn("text-sm", done || active ? "font-medium text-ink" : "text-slate")}>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
