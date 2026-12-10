import type { LucideIcon } from "lucide-react";
import { Ban, BadgeCheck, CircleCheck, CircleSlash, Clock, Hourglass, Link2, ShieldCheck, ShieldX, OctagonX } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "verified" | "not-genuine" | "revoked" | "expired";

// Literal class strings so Tailwind can see them.
export const toneClasses: Record<Tone, { pill: string; text: string; tint: string }> = {
  verified: { pill: "bg-verified-tint text-verified", text: "text-verified", tint: "bg-verified-tint" },
  "not-genuine": { pill: "bg-not-genuine-tint text-not-genuine", text: "text-not-genuine", tint: "bg-not-genuine-tint" },
  revoked: { pill: "bg-revoked-tint text-revoked", text: "text-revoked", tint: "bg-revoked-tint" },
  expired: { pill: "bg-expired-tint text-expired", text: "text-expired", tint: "bg-expired-tint" },
};

export const statuses = {
  // Credential results
  verified: { label: "Verified", icon: BadgeCheck, tone: "verified" },
  not_genuine: { label: "Not genuine", icon: OctagonX, tone: "not-genuine" },
  revoked: { label: "Revoked", icon: Ban, tone: "revoked" },
  expired: { label: "Expired", icon: Clock, tone: "expired" },
  // Issuer's view of its own documents
  valid: { label: "Valid", icon: CircleCheck, tone: "verified" },
  // Share links
  active: { label: "Active", icon: Link2, tone: "verified" },
  cancelled: { label: "Cancelled", icon: CircleSlash, tone: "expired" },
  // Organisations
  org_pending: { label: "Pending verification", icon: Hourglass, tone: "expired" },
  org_verified: { label: "Verified organisation", icon: ShieldCheck, tone: "verified" },
  org_rejected: { label: "Rejected", icon: ShieldX, tone: "not-genuine" },
} satisfies Record<string, { label: string; icon: LucideIcon; tone: Tone }>;

export type Status = keyof typeof statuses;

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const { label, icon: Icon, tone } = statuses[status];
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full pr-3 pl-2.5 text-sm font-medium whitespace-nowrap",
        toneClasses[tone].pill,
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}
