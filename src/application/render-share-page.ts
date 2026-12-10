import { shareState, watermarkText } from "@/domain/entities/share";
import { Forbidden, IntegrityError, NotFound } from "@/domain/errors/domain-error";
import { readStoredPdf } from "./verify-credential";
import { findShare, type ShareDeps } from "./view-share";

/** One page of a shared document as a watermarked PNG, only while the share is active and only for its documents. */
export async function renderSharePage(
  deps: ShareDeps,
  input: { token: string; credentialId: string; pageNumber: number },
): Promise<Uint8Array> {
  const share = await findShare(deps, input.token);
  if (!share) throw new NotFound("This URL does not exist.");
  const now = deps.clock.now();
  if (shareState(share, now) !== "active") throw new Forbidden("This URL has expired or was cancelled.");
  if (!share.credentialIds.includes(input.credentialId)) throw new NotFound("This document is not part of this URL.");

  const credential = await deps.credentials.findById(input.credentialId);
  if (!credential) throw new NotFound("This document no longer exists.");
  const pdf = await readStoredPdf(deps, credential);
  if (!pdf) throw new IntegrityError("The stored file failed its integrity check.");
  return deps.renderer.renderPage(pdf, input.pageNumber, watermarkText(share.recipient, now));
}
