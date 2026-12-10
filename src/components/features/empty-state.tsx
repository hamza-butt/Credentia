import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Empty and error states: what happened, and what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = "neutral",
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: "neutral" | "error";
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-12 place-items-center rounded-full",
          tone === "error" ? "bg-not-genuine-tint text-not-genuine" : "bg-brand-tint text-brand",
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-slate">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
