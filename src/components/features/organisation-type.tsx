import { Building2, GraduationCap, School } from "lucide-react";
import type { OrganisationType } from "@/domain/value-objects/kinds";

const types = {
  university: { label: "University", icon: GraduationCap },
  company: { label: "Company", icon: Building2 },
  training_provider: { label: "Training provider", icon: School },
} as const;

/** "University" with its icon. */
export function OrganisationTypeLabel({ type }: { type: OrganisationType }) {
  const { label, icon: Icon } = types[type];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-slate">
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}
