import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

/** Label, control and an optional hint or error underneath. */
export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-not-genuine">
          {error}
        </p>
      ) : (
        hint && <div className="text-sm text-slate">{hint}</div>
      )}
    </div>
  );
}
