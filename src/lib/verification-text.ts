import type { Verification } from "@/application/verify-credential";
import type { CheckItem } from "@/components/features/check-list";
import { formatDate, shortenMiddle } from "@/lib/format";
import { ledgerLabel } from "@/domain/entities/ledger-record";

// Turns the four checks (data) into the words shown on /s/[token] and /check.

/** The four checks with one line each on why they passed or failed. */
export function checkItems(v: Verification, fileHint = "No file was given, so it was not compared."): CheckItem[] {
  const org = v.organisation;
  const record = v.ledgerRecord;
  return [
    {
      label: "Organisation is verified",
      passed: v.checks.organisation,
      detail: v.checks.organisation
        ? `${org!.name} was verified by the trust authority${org!.verifiedAt ? ` on ${formatDate(org!.verifiedAt)}` : ""}.`
        : org
          ? `${org.name} is not a verified organisation.`
          : "The issuing organisation is unknown.",
    },
    {
      label: "Digital stamp is valid",
      passed: v.checks.signature,
      detail: v.checks.signature
        ? `Signed with the stamp of ${org!.did} (ES256).`
        : "The signature does not match the organisation's stamp.",
    },
    {
      label: "File is unchanged",
      passed: v.checks.file,
      detail:
        v.checks.file === null
          ? fileHint
          : v.checks.file
            ? "Its fingerprint matches the file that was issued."
            : "This file differs from the one that was issued.",
    },
    {
      label: "Still valid on the ledger",
      passed: v.checks.ledger,
      detail: !v.chainIntact
        ? "The ledger's hash chain is broken, so it cannot confirm anything."
        : !record
          ? "There is no ledger record for this document."
          : record.status === "revoked"
            ? `Revoked on ${formatDate(record.createdAt)} (ledger record ${ledgerLabel(record.seq)}).`
            : v.checks.ledger
              ? `Ledger record ${ledgerLabel(record.seq)} says valid, and the chain is intact.`
              : "The ledger record belongs to another organisation.",
    },
  ];
}

/** The one sentence under the result word. */
export function resultSentence(v: Verification, issuedAt: Date | string): string {
  const by = v.organisation?.name ?? "an unknown organisation";
  const on = formatDate(issuedAt);
  if (v.result === "verified") {
    return v.checks.file ? `Issued by ${by} on ${on} and unchanged since.` : `Issued by ${by} on ${on} and still valid.`;
  }
  if (v.result === "revoked") {
    return `Issued by ${by} on ${on}, then revoked by them on ${formatDate(v.ledgerRecord!.createdAt)}. Do not rely on it.`;
  }
  if (!v.checks.organisation) return "The issuing organisation is not verified, so this document cannot be trusted.";
  if (!v.checks.signature) return `The digital stamp does not match ${by}. This document was not issued by them.`;
  if (v.checks.file === false) return "This file was changed after it was issued. Do not rely on it.";
  return "The ledger does not confirm this document. Do not rely on it.";
}

/** The small technical line under a result. */
export function trustItems(v: Verification, fingerprint: string, checkedBy: "server" | "browser"): string[] {
  return [
    checkedBy === "browser" ? "Fingerprinted in your browser" : "Checked by CREDENTIA",
    "Signature ES256",
    ...(v.ledgerRecord ? [`Ledger ${ledgerLabel(v.ledgerRecord.seq)}`] : []),
    `Fingerprint ${shortenMiddle(fingerprint, 4, 4)}`,
  ];
}
