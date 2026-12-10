import {
  type Credential,
  credentialIdFor,
  MAX_PDF_BYTES,
  signedPayload,
  verificationTagText,
} from "@/domain/entities/credential";
import { keyIdForDid, organisationCode, type Organisation } from "@/domain/entities/organisation";
import { Forbidden, InvalidInput, InvalidState, OrganisationNotVerified } from "@/domain/errors/domain-error";
import type { Clock } from "@/domain/ports/clock";
import type { EmailSender } from "@/domain/ports/email-sender";
import type { Encryptor } from "@/domain/ports/encryptor";
import type { FileStorage } from "@/domain/ports/file-storage";
import type { Hasher } from "@/domain/ports/hasher";
import type { KeyWrapper } from "@/domain/ports/key-wrapper";
import type { PdfStamper } from "@/domain/ports/pdf";
import type {
  AccountDirectory,
  CredentialRepository,
  LedgerRepository,
  OrganisationRepository,
} from "@/domain/ports/repositories";
import type { Signer } from "@/domain/ports/signing";
import type { TokenGenerator } from "@/domain/ports/token-generator";
import { normaliseEmail } from "@/domain/value-objects/email";
import { parseFingerprint } from "@/domain/value-objects/fingerprint";
import { CREDENTIAL_TYPES, type CredentialType } from "@/domain/value-objects/kinds";

export type IssueCredentialDeps = {
  organisations: OrganisationRepository;
  credentials: CredentialRepository;
  ledger: LedgerRepository;
  storage: FileStorage;
  email: EmailSender;
  accounts: AccountDirectory;
  stamper: PdfStamper;
  hasher: Hasher;
  signer: Signer;
  encryptor: Encryptor;
  keyWrapper: KeyWrapper;
  tokens: TokenGenerator;
  clock: Clock;
  appUrl: string;
};

export type IssueCredentialInput = {
  actorUserId: string;
  pdf: Uint8Array;
  recipientEmail: string;
  recipientName: string;
  title: string;
  type: CredentialType;
  /** Seed only: fixed IDs and dates for the demo documents. Never taken from a request. */
  seed?: { credentialId: string; issuedAt: Date };
};

/** Stamp → fingerprint → sign → encrypt → store → ledger → deliver (SPEC 1, step 5). */
export async function issueCredential(deps: IssueCredentialDeps, input: IssueCredentialInput) {
  const organisation = await deps.organisations.findByOwner(input.actorUserId);
  if (!organisation) throw new Forbidden("Only a registered organisation can issue documents.");
  const { did, privateJwkWrapped } = assertCanIssue(organisation);

  const holderEmail = normaliseEmail(input.recipientEmail);
  const holderName = required(input.recipientName, "the recipient's name");
  const title = required(input.title, "a title");
  if (!CREDENTIAL_TYPES.includes(input.type)) throw new InvalidInput("Choose a document type.");
  if (input.pdf.byteLength > MAX_PDF_BYTES) throw new InvalidInput("The PDF is larger than 10 MB.");

  const issuedAt = input.seed?.issuedAt ?? deps.clock.now();
  const id = input.seed?.credentialId ?? (await newCredentialId(deps, organisation, input.type, issuedAt));
  if (input.seed && (await deps.credentials.exists(id))) throw new InvalidState(`${id} already exists.`);

  // Stamp first: the fingerprint and signature cover the file exactly as the holder will receive it.
  const stamped = await deps.stamper.stamp(input.pdf, {
    text: verificationTagText(organisation.name, id),
    checkUrl: `${deps.appUrl}/check?id=${encodeURIComponent(id)}`,
  });
  const fingerprint = parseFingerprint(deps.hasher.sha256Hex(stamped.pdf));
  const privateJwk = JSON.parse(new TextDecoder().decode(deps.keyWrapper.unwrap(privateJwkWrapped, organisation.id)));
  const signature = await deps.signer.sign(
    signedPayload({ credentialId: id, fingerprint, organisationDid: did, issuedAt }),
    privateJwk,
    keyIdForDid(did),
  );

  const encrypted = deps.encryptor.encrypt(stamped.pdf, id);
  const credential: Credential = {
    id,
    organisationId: organisation.id,
    holderEmail,
    holderName,
    title,
    type: input.type,
    issuedAt,
    status: "valid",
    fingerprint,
    signature,
    pdfPath: `${organisation.id}/${id}.bin`,
    pdfIv: encrypted.iv,
    pdfAuthTag: encrypted.authTag,
    wrappedFileKey: deps.keyWrapper.wrap(encrypted.fileKey, id),
    pageCount: stamped.pageCount,
    createdAt: deps.clock.now(),
  };

  await deps.storage.put(credential.pdfPath, encrypted.ciphertext);
  try {
    await deps.credentials.create(credential);
  } catch (error) {
    await deps.storage.remove(credential.pdfPath).catch(() => {});
    throw error;
  }
  try {
    await deps.ledger.append({ fingerprint, organisationDid: did, status: "valid", createdAt: deps.clock.now() });
  } catch (error) {
    // Without a ledger record the document would never verify: undo the issue instead of leaving it half done.
    await deps.credentials.remove(id).catch(() => {});
    await deps.storage.remove(credential.pdfPath).catch(() => {});
    throw error;
  }

  const emailSent = await deliver(deps, organisation, credential).then(
    () => true,
    () => false, // The document is issued either way; the holder also sees it on their next sign-in.
  );
  return { credential, stampedPdf: stamped.pdf, emailSent };
}

function assertCanIssue(organisation: Organisation) {
  const { did, privateJwkWrapped } = organisation;
  if (organisation.status !== "verified" || !did || !privateJwkWrapped) {
    throw new OrganisationNotVerified(
      "Your organisation can issue documents once the trust authority has verified it.",
    );
  }
  return { did, privateJwkWrapped };
}

function required(value: string, what: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 300) throw new InvalidInput(`Enter ${what}.`);
  return trimmed;
}

async function newCredentialId(
  deps: Pick<IssueCredentialDeps, "credentials" | "tokens">,
  organisation: Organisation,
  type: CredentialType,
  issuedAt: Date,
): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const id = credentialIdFor(organisationCode(organisation.domain), type, issuedAt, deps.tokens.randomInt(10_000));
    if (!(await deps.credentials.exists(id))) return id;
  }
  throw new InvalidState("Could not find a free credential ID. Try again.");
}

async function deliver(deps: IssueCredentialDeps, organisation: Organisation, credential: Credential) {
  const hasAccount = await deps.accounts.hasConfirmedAccount(credential.holderEmail);
  await deps.email.send(
    hasAccount
      ? {
          to: credential.holderEmail,
          subject: `${organisation.name} issued you a document`,
          body: `"${credential.title}" is now in your CREDENTIA documents. You can share it with a link that proves it is genuine.`,
          link: `${deps.appUrl}/me`,
        }
      : {
          to: credential.holderEmail,
          subject: `${organisation.name} sent you a document on CREDENTIA`,
          body: `"${credential.title}" is waiting for you. Create a CREDENTIA account with ${credential.holderEmail} to see it and share it.`,
          link: `${deps.appUrl}/register?email=${encodeURIComponent(credential.holderEmail)}`,
        },
  );
}
