// npm run seed: clears and recreates all demo data (SPEC 8). Safe to run again.
// Documents go through the real use cases, so they get the tag, fingerprint, signature, ledger record and encryption.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getContainer } from "@/composition/container";
import { DEMO_ACCOUNTS, DEMO_COMPANY_EMAIL } from "@/composition/demo-accounts";
import { signedPayload } from "@/domain/entities/credential";
import { verifyChain } from "@/domain/entities/ledger-record";
import { toLedgerRecord } from "@/infrastructure/ledger/supabase-ledger-repository";
import { CREDENTIALS_BUCKET } from "@/infrastructure/storage/supabase-file-storage";
import { formatDate } from "@/lib/format";
import { certificatePdf, letterPdf, tamperTitleLine } from "./lib/demo-pdfs";

const UPT = "Politehnica University of Timișoara";
const NOVA = "Nova Software SRL";

const users = DEMO_ACCOUNTS;

const c = getContainer();
const { db, deps } = c;

async function main() {
  guardLocalDatabase();
  const today = new Date();

  step("Clearing demo data");
  must(await db.rpc("reset_demo_data"));
  must(await db.storage.emptyBucket(CREDENTIALS_BUCKET));
  await deleteDemoUsers();

  step("Creating accounts");
  const ids = Object.fromEntries(
    await Promise.all(Object.entries(users).map(async ([key, u]) => [key, await createUser(u)] as const)),
  ) as Record<keyof typeof users, string>;
  must(await db.from("trust_admins").insert({ user_id: ids.trust }));

  step("Registering and verifying organisations");
  const register = (userId: string, type: "university" | "company" | "training_provider", name: string, domain: string, contactEmail: string) =>
    c.registerOrganisation({ userId, type, name, domain, contactEmail });
  const upt = await register(ids.upt, "university", UPT, "upt.ro", users.upt.email);
  const nova = await register(ids.nova, "company", NOVA, "novasoftware.ro", users.nova.email);
  await register(ids.academy, "training_provider", "Timișoara Coding Academy", "codingacademy.ro", users.academy.email);
  await c.approveOrganisation({ actorUserId: ids.trust, organisationId: upt.organisation.id });
  await c.approveOrganisation({ actorUserId: ids.trust, organisationId: nova.organisation.id });

  step("Issuing documents");
  const uptCertificate = (title: string, holder: string, issuedAt: Date, credentialId: string, signatories: [string, string]) =>
    certificatePdf({ organisation: UPT, title, holder, placeAndDate: `Timișoara, ${formatDate(issuedAt)}`, credentialId, signatories, monogram: "UPT" });

  const issue = async (
    actor: string,
    pdf: Uint8Array,
    holder: { email: string; name: string },
    title: string,
    type: "degree" | "certificate" | "experience_letter" | "award",
    credentialId: string,
    issuedAt: Date,
  ) => {
    const result = await c.issueCredential({
      actorUserId: actor,
      pdf,
      recipientEmail: holder.email,
      recipientName: holder.name,
      title,
      type,
      seed: { credentialId, issuedAt },
    });
    console.log(`  ${credentialId}  ${title}  ->  ${holder.email}`);
    return result;
  };

  const bscDate = new Date("2024-07-05T10:00:00Z");
  await issue(ids.upt, await uptCertificate("Bachelor of Science, Computer Science", "Anna Schmidt", bscDate, "CRED-UPT-BSC-2024-0412", ["The Rector", "The Dean"]), users.anna, "BSc Computer Science", "degree", "CRED-UPT-BSC-2024-0412", bscDate);

  const mscDate = new Date("2026-07-03T10:00:00Z");
  const msc = await issue(ids.upt, await uptCertificate("Master of Science, Software Engineering", "Anna Schmidt", mscDate, "CRED-UPT-MSC-2026-0087", ["The Rector", "The Dean"]), users.anna, "MSc Software Engineering", "degree", "CRED-UPT-MSC-2026-0087", mscDate);

  // Decision: issued on the day the seed runs, never in the future.
  const hackathon = await issue(ids.upt, await uptCertificate("Winner (team), E³UDRES² Hackathon 2026", "Anna Schmidt", today, "CRED-UPT-HACK-2026-1043", ["Organising Committee", "Jury Chair"]), users.anna, "Winner (team), E³UDRES² Hackathon 2026", "award", "CRED-UPT-HACK-2026-1043", today);

  const letterDate = new Date("2026-09-30T10:00:00Z");
  const letter = await issue(
    ids.nova,
    await letterPdf({
      organisation: NOVA,
      address: "Strada Paris 2A, 300003 Timișoara, Romania  ·  novasoftware.ro",
      date: `Timișoara, ${formatDate(letterDate)}`,
      heading: "Experience letter",
      paragraphs: [
        "To whom it may concern,",
        "We confirm that Anna Schmidt worked at Nova Software SRL as a Junior Software Engineer from March 2025 to September 2026.",
        "Anna built and maintained services for our document platform in TypeScript and Go, took part in code reviews and on-call duty, and mentored two interns. She was a reliable, careful engineer and a pleasure to work with.",
        "We recommend her without reservation.",
      ],
      signatory: "Ioana Marin",
      role: "Head of People, Nova Software SRL",
      credentialId: "CRED-NOVA-EXP-2026-0007",
    }),
    users.anna,
    "Experience letter, Junior Software Engineer",
    "experience_letter",
    "CRED-NOVA-EXP-2026-0007",
    letterDate,
  );

  await issue(ids.upt, await uptCertificate("Participant, E³UDRES² Hackathon 2026", "Max Weber", today, "CRED-UPT-HACK-2026-1044", ["Organising Committee", "Jury Chair"]), users.max, "Participant, E³UDRES² Hackathon 2026", "certificate", "CRED-UPT-HACK-2026-1044", today);
  await c.revokeCredential({ actorUserId: ids.upt, credentialId: "CRED-UPT-HACK-2026-1044" });
  console.log("  CRED-UPT-HACK-2026-1044  revoked");

  step("Creating the demo share for XYZ GmbH");
  const share = await c.createShare({
    actorUserId: ids.anna,
    actorEmail: users.anna.email,
    credentialIds: [msc.credential.id, letter.credential.id],
    recipient: "XYZ GmbH",
    expiresInDays: 2,
  });
  // The home page's company card opens the newest link sent to this address.
  await deps.email.send({
    to: DEMO_COMPANY_EMAIL,
    subject: "Anna Schmidt shared 2 documents with you",
    body: "Anna Schmidt shared MSc Software Engineering (Politehnica University of Timișoara) and Experience letter, Junior Software Engineer (Nova Software SRL) with XYZ GmbH. The link works for 2 days and is view only.",
    link: share.url,
  });

  step("Writing demo files to public/demo");
  const dir = join(process.cwd(), "public/demo");
  await mkdir(dir, { recursive: true });
  const tampered = await tamperTitleLine(hackathon.stampedPdf, 0, "Winner (team)", "Winner (solo)");
  await writeFile(join(dir, "original-certificate.pdf"), hackathon.stampedPdf);
  await writeFile(join(dir, "tampered-certificate.pdf"), tampered);
  await writeFile(
    join(dir, "sample-certificate.pdf"),
    await certificatePdf({
      organisation: UPT,
      title: "Certificate of Completion, Applied Machine Learning",
      holder: "Lena Popescu",
      placeAndDate: `Timișoara, ${formatDate(today)}`,
      signatories: ["Course Director", "The Dean"],
      monogram: "UPT",
    }),
  );

  step("Checking what was written");
  const { data: ledgerRows } = must(await db.from("ledger").select().order("seq"));
  const chain = verifyChain(deps.hasher, ledgerRows!.map(toLedgerRecord));
  const uptKey = (await deps.organisations.findById(upt.organisation.id))!.publicJwk!;
  const mscSignatureOk = await deps.verifier.verify(
    msc.credential.signature,
    uptKey,
    signedPayload({ credentialId: msc.credential.id, fingerprint: msc.credential.fingerprint, organisationDid: "did:web:upt.ro", issuedAt: msc.credential.issuedAt }),
  );
  const tamperedDiffers = deps.hasher.sha256Hex(tampered) !== hackathon.credential.fingerprint;
  console.log(`  ledger: ${ledgerRows!.length} records, chain ${chain.intact ? "intact" : "BROKEN"}`);
  console.log(`  MSc signature: ${mscSignatureOk ? "valid" : "INVALID"}; tampered file fingerprint differs: ${tamperedDiffers}`);
  if (!chain.intact || !mscSignatureOk || !tamperedDiffers) throw new Error("Seed self-check failed.");

  console.log(`\nDone. Demo share for XYZ GmbH (expires ${formatDate(share.share.expiresAt)}):\n  ${share.url}\n`);
  console.log("Accounts:");
  for (const u of Object.values(users)) console.log(`  ${u.email.padEnd(26)} ${u.password}`);
}


/** The seed deletes data: refuse anything but the local Supabase unless explicitly allowed. */
function guardLocalDatabase() {
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid");
  if (!["127.0.0.1", "localhost"].includes(url.hostname) && process.env.SEED_ALLOW_REMOTE !== "yes") {
    throw new Error(`Refusing to seed ${url.host}: it is not the local Supabase. Set SEED_ALLOW_REMOTE=yes to override.`);
  }
}

async function deleteDemoUsers() {
  for (;;) {
    const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw error;
    const demo = data.users.filter((u) => u.email?.endsWith(".demo"));
    if (demo.length === 0) return;
    for (const u of demo) {
      const { error: deleteError } = await db.auth.admin.deleteUser(u.id);
      if (deleteError) throw deleteError;
    }
  }
}

async function createUser(u: { email: string; password: string; name: string }) {
  const { data, error } = await db.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true, // seed accounts are pre-confirmed
    user_metadata: { full_name: u.name },
  });
  if (error) throw new Error(`Could not create ${u.email}: ${error.message}`);
  return data.user.id;
}

function must<T extends { error: unknown }>(result: T): T {
  if (result.error) throw result.error instanceof Error ? result.error : new Error(JSON.stringify(result.error));
  return result;
}

function step(text: string) {
  console.log(`\n${text}`);
}

main().catch((error) => {
  console.error("\nSeed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
