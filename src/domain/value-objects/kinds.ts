// Closed sets of values used across the domain (mirrors the database check constraints).

export const ORGANISATION_TYPES = ["university", "company", "training_provider"] as const;
export type OrganisationType = (typeof ORGANISATION_TYPES)[number];

export const ORGANISATION_STATUSES = ["pending", "verified", "rejected"] as const;
export type OrganisationStatus = (typeof ORGANISATION_STATUSES)[number];

export const CREDENTIAL_TYPES = ["degree", "certificate", "experience_letter", "award", "other"] as const;
export type CredentialType = (typeof CREDENTIAL_TYPES)[number];

export const CREDENTIAL_STATUSES = ["valid", "revoked"] as const;
export type CredentialStatus = (typeof CREDENTIAL_STATUSES)[number];

/** How long a share URL works. */
export const EXPIRY_DAYS = [1, 2, 7, 30] as const;
export type ExpiryDays = (typeof EXPIRY_DAYS)[number];
