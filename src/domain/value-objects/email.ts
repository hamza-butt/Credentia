import { InvalidInput } from "@/domain/errors/domain-error";

/** The email is the ID that links a document to a person, so it is always stored lower-cased and trimmed. */
export function normaliseEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new InvalidInput(`"${raw.trim()}" is not a valid email address.`);
  }
  return email;
}
