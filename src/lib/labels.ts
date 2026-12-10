import type { CredentialType } from "@/domain/value-objects/kinds";

export const CREDENTIAL_TYPE_LABELS: Record<CredentialType, string> = {
  degree: "Degree",
  certificate: "Certificate",
  experience_letter: "Experience letter",
  award: "Award",
  other: "Other",
};
