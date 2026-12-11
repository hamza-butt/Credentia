import "server-only";

/** The seeded demo logins (SPEC 8). Server only: the login page's demo buttons sign in with these. */
export const DEMO_ACCOUNTS = {
  trust: { email: "trust@credentia.demo", password: "Demo-Trust-2026!", name: "CREDENTIA Trust Authority" },
  upt: { email: "registrar@upt.demo", password: "Demo-UPT-2026!", name: "UPT Registrar" },
  fulda: { email: "registrar@hs-fulda.demo", password: "Demo-Fulda-2026!", name: "Hochschule Fulda Registrar" },
  bank: { email: "hr@deutschebank.demo", password: "Demo-Bank-2026!", name: "Deutsche Bank HR" },
  academy: { email: "office@academy.demo", password: "Demo-Academy-2026!", name: "Coding Academy Office" },
  hamza: { email: "hamza.butt@gmail.demo", password: "Demo-Hamza-2026!", name: "Hamza Butt" },
  max: { email: "max.weber@gmail.demo", password: "Demo-Max-2026!", name: "Max Weber" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

/** XYZ GmbH has no account; the seed delivers its demo share link to this address in the outbox. */
export const DEMO_COMPANY_EMAIL = "hr@xyz-gmbh.demo";
