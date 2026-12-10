export type Share = {
  /** Readable ID, e.g. SHR-XYZ-7F3A. */
  id: string;
  ownerUserId: string;
  /** Company the documents are shared with, e.g. "XYZ GmbH". */
  recipient: string;
  /** sha256(token); the token itself is never stored. */
  tokenHash: string;
  expiresAt: Date;
  revoked: boolean;
  openCount: number;
  lastOpenedAt: Date | null;
  createdAt: Date;
  credentialIds: string[];
};

export type ShareState = "active" | "expired" | "cancelled";

export function shareState(share: Pick<Share, "expiresAt" | "revoked">, now: Date): ShareState {
  if (share.revoked) return "cancelled";
  return now.getTime() < share.expiresAt.getTime() ? "active" : "expired";
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const shareExpiry = (now: Date, days: number) => new Date(now.getTime() + days * DAY_MS);

/** "SHR-XYZ-7F3A": recipient initials for humans, a random suffix for uniqueness. */
export function shareIdFor(recipient: string, suffix: number): string {
  const code = recipient.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "CO";
  return `SHR-${code}-${suffix.toString(16).toUpperCase().padStart(4, "0")}`;
}

const watermarkDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Bucharest" });

/** Drawn across every viewed page: "Shared with XYZ GmbH · 15 Dec 2026 · view only" (the date it is viewed). */
export const watermarkText = (recipient: string, viewedAt: Date) =>
  `Shared with ${recipient} · ${watermarkDate.format(viewedAt)} · view only`;

/** Share tokens are 32 random bytes, base64url: 43 characters. Anything else is not worth a lookup. */
export const looksLikeShareToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);
