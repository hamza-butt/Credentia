import type { CheckOutcome } from "@/application/check-document";
import { CheckList } from "@/components/features/check-list";
import { CopyValue } from "@/components/features/copy-value";
import { Detail } from "@/components/features/detail";
import { ResultBanner } from "@/components/features/result-banner";
import { TrustStrip } from "@/components/features/trust-strip";
import { formatDate } from "@/lib/format";
import { CREDENTIAL_TYPE_LABELS } from "@/lib/labels";
import { checkItems, resultSentence, trustItems } from "@/lib/verification-text";

/**
 * The result card on /check, for a dropped file (fingerprinted in the browser) or a certificate ID from a QR code.
 * Shows who issued what and when; never the holder.
 */
export function CheckResult({ outcome, source, fingerprint }: { outcome: CheckOutcome; source: "file" | "id"; fingerprint?: string }) {
  if (!outcome.found) {
    return source === "file" ? (
      <ResultBanner
        result="not_genuine"
        sentence="No document with this exact fingerprint was issued through CREDENTIA. It was changed after it was issued, or never issued at all."
        footer={fingerprint && <TrustStrip items={["Fingerprinted in your browser", `Fingerprint ${fingerprint.slice(0, 4)}…${fingerprint.slice(-4)}`]} />}
      />
    ) : (
      <ResultBanner
        result="not_genuine"
        sentence="No document with this certificate ID was issued through CREDENTIA. Check the ID, or drop the file below."
      />
    );
  }
  const v = outcome.verification;
  return (
    <div className="grid gap-6">
      <ResultBanner
        result={v.result}
        sentence={resultSentence(v, outcome.issuedAt)}
        footer={<TrustStrip items={trustItems(v, outcome.fingerprint, source === "file" ? "browser" : "server")} />}
      >
        <CheckList checks={checkItems(v, "Checked by certificate ID. Drop the file below to compare it too.")} />
      </ResultBanner>
      <dl className="grid gap-x-8 gap-y-4 rounded-xl border border-line bg-surface px-6 py-5 sm:grid-cols-2 sm:px-8">
        <Detail term="Document">
          <span className="font-medium text-ink">{outcome.title}</span>
          <span className="block text-sm text-slate">{CREDENTIAL_TYPE_LABELS[outcome.type]}</span>
        </Detail>
        <Detail term="Issued by">
          <span className="font-medium text-ink">{v.organisation?.name ?? "Unknown organisation"}</span>
          {v.organisation?.did && <span className="block font-mono text-xs text-slate">{v.organisation.did}</span>}
        </Detail>
        <Detail term="Issued on">
          <span className="text-ink tabular-nums">{formatDate(outcome.issuedAt)}</span>
        </Detail>
        <Detail term="Certificate ID">
          <CopyValue value={outcome.credentialId} label="Certificate ID" />
        </Detail>
      </dl>
    </div>
  );
}
