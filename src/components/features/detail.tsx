import type { ReactNode } from "react";

/** One labelled value inside a <dl> of document details. */
export function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1">
      <dt className="text-xs font-medium tracking-[0.08em] text-slate uppercase">{term}</dt>
      <dd className="min-w-0 text-base">{children}</dd>
    </div>
  );
}
