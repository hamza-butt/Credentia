import "server-only";
import { approveOrganisation } from "@/application/approve-organisation";
import { cancelShare } from "@/application/cancel-share";
import { checkFile, checkId } from "@/application/check-document";
import { renderSharePage } from "@/application/render-share-page";
import { viewShare } from "@/application/view-share";
import { downloadDocument } from "@/application/download-document";
import { listMyDocuments } from "@/application/list-my-documents";
import { listMyShares } from "@/application/list-my-shares";
import { createShare, type CreateShareInput } from "@/application/create-share";
import { getAccount } from "@/application/get-account";
import { listOrganisationCredentials } from "@/application/list-organisation-credentials";
import { listOrganisationsForReview } from "@/application/list-organisations-for-review";
import { demoShareLink, listOutbox } from "@/application/list-outbox";
import { previewPdf } from "@/application/preview-pdf";
import { rejectOrganisation } from "@/application/reject-organisation";
import { issueCredential, type IssueCredentialInput } from "@/application/issue-credential";
import { registerOrganisation, type RegisterOrganisationInput } from "@/application/register-organisation";
import { revokeCredential } from "@/application/revoke-credential";
import { AesGcmEncryptor } from "@/infrastructure/crypto/aes-gcm-encryptor";
import { JoseKeyPairGenerator, JoseSigner, JoseVerifier } from "@/infrastructure/crypto/jose-es256";
import { MasterKeyWrapper } from "@/infrastructure/crypto/master-key-wrapper";
import { NodeHasher } from "@/infrastructure/crypto/node-hasher";
import { RandomTokenGenerator } from "@/infrastructure/crypto/random-token-generator";
import { OutboxEmailSender } from "@/infrastructure/email/outbox-email-sender";
import { SupabaseLedgerRepository } from "@/infrastructure/ledger/supabase-ledger-repository";
import { PdfLibStamper } from "@/infrastructure/pdf/pdf-lib-stamper";
import { PdfJsPageRenderer } from "@/infrastructure/pdf/pdfjs-page-renderer";
import { SupabaseFileStorage } from "@/infrastructure/storage/supabase-file-storage";
import { createAdminClient } from "@/infrastructure/supabase/admin-client";
import { SupabaseCredentialRepository } from "@/infrastructure/supabase/credential-repository";
import {
  SupabaseAccountDirectory,
  SupabaseOrganisationRepository,
  SupabaseTrustAuthorityRepository,
} from "@/infrastructure/supabase/organisation-repository";
import { SupabaseShareRepository } from "@/infrastructure/supabase/share-repository";
import { SystemClock } from "@/infrastructure/system-clock";
import { DEMO_COMPANY_EMAIL } from "./demo-accounts";

function build() {
  const db = createAdminClient();
  const hasher = new NodeHasher();
  const outbox = new OutboxEmailSender(db);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const deps = {
    appUrl,
    hasher,
    clock: new SystemClock(),
    organisations: new SupabaseOrganisationRepository(db),
    trustAuthority: new SupabaseTrustAuthorityRepository(db),
    accounts: new SupabaseAccountDirectory(db),
    credentials: new SupabaseCredentialRepository(db),
    shares: new SupabaseShareRepository(db),
    ledger: new SupabaseLedgerRepository(db, hasher),
    storage: new SupabaseFileStorage(db),
    email: outbox,
    outbox,
    keyWrapper: new MasterKeyWrapper(process.env.MASTER_KEY),
    keyPairs: new JoseKeyPairGenerator(),
    signer: new JoseSigner(),
    verifier: new JoseVerifier(),
    encryptor: new AesGcmEncryptor(),
    stamper: new PdfLibStamper(),
    renderer: new PdfJsPageRenderer(),
    tokens: new RandomTokenGenerator(),
  };

  type Actor = { actorUserId: string };
  return {
    deps,
    db,
    getAccount: (input: { userId: string }) => getAccount(deps, input),
    listOrganisationsForReview: (input: Actor) => listOrganisationsForReview(deps, input),
    rejectOrganisation: (input: Actor & { organisationId: string; reason: string }) => rejectOrganisation(deps, input),
    listOrganisationCredentials: (input: Actor) => listOrganisationCredentials(deps, input),
    previewPdf: (input: Actor & { pdf: Uint8Array }) => previewPdf(deps, input),
    listOutbox: () => listOutbox(deps),
    demoShareLink: () => demoShareLink(deps, { companyEmail: DEMO_COMPANY_EMAIL }),
    registerOrganisation: (input: RegisterOrganisationInput) => registerOrganisation(deps, input),
    approveOrganisation: (input: { actorUserId: string; organisationId: string }) => approveOrganisation(deps, input),
    issueCredential: (input: IssueCredentialInput) => issueCredential(deps, input),
    revokeCredential: (input: { actorUserId: string; credentialId: string }) => revokeCredential(deps, input),
    createShare: (input: CreateShareInput) => createShare(deps, input),
    listMyDocuments: (input: { actorEmail: string }) => listMyDocuments(deps, input),
    downloadDocument: (input: { actorEmail: string; credentialId: string }) => downloadDocument(deps, input),
    listMyShares: (input: Actor) => listMyShares(deps, input),
    cancelShare: (input: Actor & { shareId: string }) => cancelShare(deps, input),
    viewShare: (input: { token: string; countOpen: boolean }) => viewShare(deps, input),
    renderSharePage: (input: { token: string; credentialId: string; pageNumber: number }) => renderSharePage(deps, input),
    checkFile: (input: { sha256: string }) => checkFile(deps, input),
    checkId: (input: { credentialId: string }) => checkId(deps, input),
  };
}

let container: ReturnType<typeof build> | undefined;

/** Built on first use, so a missing env variable fails the request that needs it, not the import. */
export function getContainer() {
  return (container ??= build());
}
