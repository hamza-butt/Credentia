import "server-only";

/** The seeded demo logins (SPEC 8). Server only: the login page's demo buttons sign in with these. */
export const DEMO_ACCOUNTS = {
  trust: { email: "trust@credentia.demo", password: "Demo-Trust-2026!", name: "CREDENTIA Trust Authority" },
  upt: { email: "registrar@upt.demo", password: "Demo-UPT-2026!", name: "UPT Registrar" },
  nova: { email: "hr@nova.demo", password: "Demo-Nova-2026!", name: "Nova Software HR" },
  academy: { email: "office@academy.demo", password: "Demo-Academy-2026!", name: "Coding Academy Office" },
  anna: { email: "anna.schmidt@gmail.demo", password: "Demo-Anna-2026!", name: "Anna Schmidt" },
  max: { email: "max.weber@gmail.demo", password: "Demo-Max-2026!", name: "Max Weber" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

/** XYZ GmbH has no account; the seed delivers its demo share link to this address in the outbox. */
export const DEMO_COMPANY_EMAIL = "hr@xyz-gmbh.demo";
