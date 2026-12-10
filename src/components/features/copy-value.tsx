"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { shortenMiddle } from "@/lib/format";
import { cn } from "@/lib/utils";

/** An ID or fingerprint in monospace, optionally shortened, with a copy button. */
export function CopyValue({
  value,
  label,
  shorten = false,
  className,
}: {
  value: string;
  /** What is copied, for the button label and toast: "Credential ID". */
  label: string;
  shorten?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(`Could not copy the ${label.toLowerCase()}. Select it and copy it by hand.`);
    }
  }

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate font-mono text-sm text-ink tabular-nums" title={value}>
        {shorten ? shortenMiddle(value, 8, 6) : value}
      </span>
      <Tooltip>
        <TooltipTrigger
          render={<Button variant="ghost" size="icon-sm" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`} />}
        >
          {copied ? <Check className="text-verified" /> : <Copy className="text-slate" />}
        </TooltipTrigger>
        <TooltipContent>{copied ? "Copied" : `Copy ${label.toLowerCase()}`}</TooltipContent>
      </Tooltip>
    </span>
  );
}
