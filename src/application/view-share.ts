import { looksLikeShareToken, type Share, shareState, watermarkText } from "@/domain/entities/share";
import type { Clock } from "@/domain/ports/clock";
import type { PdfPageRenderer } from "@/domain/ports/pdf";
import type { CredentialRepository, ShareRepository } from "@/domain/ports/repositories";
import type { CredentialType } from "@/domain/value-objects/kinds";
import { type FileDeps, readStoredPdf, type Verification, verifyCredential, type VerifyDeps } from "./verify-credential";

export type SharedDocument = {
  credentialId: string;
  title: string;
  type: CredentialType;
  holderName: string;
  issuedAt: Date;
  fingerprint: string;
  verification: Verification;
  /** Pixel size of each page image; empty when the file could not be read. */
  pages: { width: number; height: number }[];
};

export type ShareView =
  | { state: "unknown" }
  | { state: "expired" | "cancelled"; recipient: string; sharedBy: string; expiresAt: Date }
  | { state: "active"; recipient: string; sharedBy: string; expiresAt: Date; watermark: string; documents: SharedDocument[] };

export type ShareDeps = VerifyDeps &
  FileDeps & { shares: ShareRepository; credentials: CredentialRepository; renderer: PdfPageRenderer; clock: Clock };

/** Finds the share for a token, comparing hashes in constant time. Never stores or logs the token. */
export async function findShare(deps: Pick<ShareDeps, "shares" | "hasher">, token: string): Promise<Share | null> {
  if (!looksLikeShareToken(token)) return null;
  const tokenHash = deps.hasher.sha256Hex(token);
  const share = await deps.shares.findByTokenHash(tokenHash);
  return share && deps.hasher.equalHex(share.tokenHash, tokenHash) ? share : null;
}

/**
 * The company view: for every shared document the four checks, its details and its page sizes. Never the PDF.
 * `countOpen` is true for a real page view, so the holder sees how often the URL was opened.
 */
export async function viewShare(deps: ShareDeps, input: { token: string; countOpen: boolean }): Promise<ShareView> {
  const share = await findShare(deps, input.token);
  if (!share) return { state: "unknown" };

  const now = deps.clock.now();
  // A stable order for the company: oldest first, as listed in the share email.
  const credentials = (await deps.credentials.findByIds(share.credentialIds)).sort((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime());
  const sharedBy = credentials[0]?.holderName ?? "The holder";
  const state = shareState(share, now);
  if (state !== "active") return { state, recipient: share.recipient, sharedBy, expiresAt: share.expiresAt };

  if (input.countOpen) await deps.shares.recordOpen(share.id, now);
  const documents = await Promise.all(
    credentials.map(async (credential): Promise<SharedDocument> => {
      const pdf = await readStoredPdf(deps, credential);
      const verification = await verifyCredential(deps, credential, pdf ? deps.hasher.sha256Hex(pdf) : "unreadable");
      return {
        credentialId: credential.id,
        title: credential.title,
        type: credential.type,
        holderName: credential.holderName,
        issuedAt: credential.issuedAt,
        fingerprint: credential.fingerprint,
        verification,
        pages: pdf ? await deps.renderer.pageSizes(pdf).catch(() => []) : [],
      };
    }),
  );
  return {
    state,
    recipient: share.recipient,
    sharedBy,
    expiresAt: share.expiresAt,
    watermark: watermarkText(share.recipient, now),
    documents,
  };
}
