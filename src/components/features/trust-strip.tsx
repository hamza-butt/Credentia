"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "The organisation is verified",
    text: "A trust authority checked the organisation before it could issue anything, and gave it its own digital stamp.",
  },
  {
    title: "The digital stamp is valid",
    text: "The document's fingerprint was signed with the organisation's private key. Only that organisation could have made this signature.",
  },
  {
    title: "The file is unchanged",
    text: "We compute the SHA-256 fingerprint of the file again. One changed letter gives a completely different fingerprint.",
  },
  {
    title: "It is still valid on the ledger",
    text: "Every issue and revocation is written to a hash-chained ledger, so a revoked document can never look valid again.",
  },
];

/** Small technical proof line under a result, with an explainer dialog. */
export function TrustStrip({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-1", className)}>
      <p className="font-mono text-xs text-slate">
        {items.map((item, i) => (
          <span key={item}>
            {i > 0 && <span aria-hidden> · </span>}
            {item}
          </span>
        ))}
      </p>
      <Dialog>
        <DialogTrigger render={<Button variant="link" size="sm" className="h-auto px-0 text-brand" />}>
          How this works
        </DialogTrigger>
        <DialogContent className="gap-6 p-6 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">How CREDENTIA checks a document</DialogTitle>
            <DialogDescription>Four checks, each one independent of the others.</DialogDescription>
          </DialogHeader>
          <ol className="grid gap-4">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-tint font-heading text-xs font-semibold text-brand">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{step.title}</p>
                  <p className="text-sm text-slate">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </DialogContent>
      </Dialog>
    </div>
  );
}
