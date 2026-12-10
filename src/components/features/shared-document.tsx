import type { SharedDocument } from "@/application/view-share";
import { CheckList } from "@/components/features/check-list";
import { CopyValue } from "@/components/features/copy-value";
import { Detail } from "@/components/features/detail";
import { DocumentViewer } from "@/components/features/document-viewer";
import { ResultBanner } from "@/components/features/result-banner";
import { TrustStrip } from "@/components/features/trust-strip";
import { formatDate } from "@/lib/format";
import { CREDENTIAL_TYPE_LABELS } from "@/lib/labels";
import { checkItems, resultSentence, trustItems } from "@/lib/verification-text";

/** One shared document on /s/[token]: the verdict with its four checks, the details, then the view-only pages. */
export function SharedDocumentView({ document: d, token, watermark }: { document: SharedDocument; token: string; watermark: string }) {
  const v = d.verification;
  const pageSrc = (n: number) => `/api/share/${encodeURIComponent(token)}/page/${encodeURIComponent(d.credentialId)}/${n}`;
  return (
    <div className="grid gap-8">
      <ResultBanner
        result={v.result}
        sentence={resultSentence(v, d.issuedAt)}
        footer={<TrustStrip items={trustItems(v, d.fingerprint, "server")} />}
      >
        <CheckList checks={checkItems(v)} />
      </ResultBanner>

      <section aria-label="Document details" className="rounded-xl border border-line bg-surface px-6 py-5 sm:px-8">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <Detail term="Issued by">
            <span className="font-medium text-ink">{v.organisation?.name ?? "Unknown organisation"}</span>
            {v.organisation?.did && <span className="block font-mono text-xs text-slate">{v.organisation.did}</span>}
          </Detail>
          <Detail term="Document">
            <span className="font-medium text-ink">{d.title}</span>
            <span className="block text-sm text-slate">{CREDENTIAL_TYPE_LABELS[d.type]}</span>
          </Detail>
          <Detail term="Issued to">
            <span className="text-ink">{d.holderName}</span>
          </Detail>
          <Detail term="Issued on">
            <span className="text-ink tabular-nums">{formatDate(d.issuedAt)}</span>
          </Detail>
          <Detail term="Certificate ID">
            <CopyValue value={d.credentialId} label="Certificate ID" />
          </Detail>
          <Detail term="Fingerprint (SHA-256)">
            <CopyValue value={d.fingerprint} label="Fingerprint" shorten />
          </Detail>
        </dl>
      </section>

      {d.pages.length > 0 ? (
        <DocumentViewer
          state="ready"
          watermark={watermark}
          overlay={false}
          pages={d.pages.map((size, i) => ({ src: pageSrc(i + 1), ...size }))}
        />
      ) : (
        <DocumentViewer state="error" watermark={watermark} message="The stored file failed its integrity check, so its pages are not shown." />
      )}
    </div>
  );
}
