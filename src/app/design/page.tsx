import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inbox, Share2, Download } from "lucide-react";
import { CertificateCard, CertificateCardSkeleton } from "@/components/features/certificate-card";
import { CheckList, type CheckItem } from "@/components/features/check-list";
import { CopyValue } from "@/components/features/copy-value";
import { DocumentViewer } from "@/components/features/document-viewer";
import { EmptyState } from "@/components/features/empty-state";
import { MyDocuments } from "@/components/features/my-documents";
import { QrCode } from "@/components/features/qr-code";
import { SharesList } from "@/components/features/shares-list";
import { ResultBanner, type Result } from "@/components/features/result-banner";
import { StatusBadge, statuses, type Status } from "@/components/features/status-badge";
import { TrustStrip } from "@/components/features/trust-strip";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { ControlsDemo } from "./controls-demo";

// Hidden review page for the design system (SPEC 7a). Not linked from navigation.
export const metadata: Metadata = {
  title: "Design system · CREDENTIA",
  robots: { index: false, follow: false },
};

const colours: { group: string; items: { name: string; token: string; hex: string; dark?: boolean }[] }[] = [
  {
    group: "Neutrals",
    items: [
      { name: "Ink", token: "--ink", hex: "#0F1B2D", dark: true },
      { name: "Slate", token: "--slate", hex: "#56606E", dark: true },
      { name: "Line", token: "--line", hex: "#E3E7EE" },
      { name: "Canvas", token: "--canvas", hex: "#F6F7FA" },
      { name: "Surface", token: "--surface", hex: "#FFFFFF" },
      { name: "Paper", token: "--paper", hex: "#FFFDF8" },
      { name: "Backdrop", token: "--backdrop", hex: "#E9ECF1" },
    ],
  },
  {
    group: "Brand",
    items: [
      { name: "Brand", token: "--brand", hex: "#087F5B", dark: true },
      { name: "Brand hover", token: "--brand-hover", hex: "#066B4C", dark: true },
      { name: "Brand tint", token: "--brand-tint", hex: "#E6F7F1" },
    ],
  },
];

const statusPairs: { name: string; text: string; tint: string; ratio: string }[] = [
  { name: "Verified", text: "--verified", tint: "--verified-tint", ratio: "4.80" },
  { name: "Not genuine", text: "--not-genuine", tint: "--not-genuine-tint", ratio: "5.75" },
  { name: "Revoked", text: "--revoked", tint: "--revoked-tint", ratio: "4.94" },
  { name: "Expired", text: "--expired", tint: "--expired-tint", ratio: "6.64" },
];

const typeScale = [
  { cls: "text-3xl", px: 48, sample: "Provable in one scan" },
  { cls: "text-2xl", px: 32, sample: "Welcome back, Anna" },
  { cls: "text-xl", px: 24, sample: "Issue a document" },
  { cls: "text-lg", px: 20, sample: "Credentials" },
  { cls: "text-base", px: 16, sample: "The shared URL is the official proof." },
  { cls: "text-sm", px: 14, sample: "Issued by Politehnica University of Timișoara" },
  { cls: "text-xs", px: 12, sample: "Page 1 of 2" },
];

const checksPassed: CheckItem[] = [
  { label: "Organisation is verified", detail: "Politehnica University of Timișoara, verified by the trust authority", passed: true },
  { label: "Digital stamp is valid", detail: "ES256 signature matches the organisation's public key", passed: true },
  { label: "File is unchanged", detail: "Fingerprint matches the one recorded at issue", passed: true },
  { label: "Still valid on the ledger", detail: "Latest ledger record: valid, chain intact", passed: true },
];

const banners: { result: Result; sentence: string; checks: CheckItem[] }[] = [
  {
    result: "verified",
    sentence: "Issued by Politehnica University of Timișoara on 3 July 2026 and unchanged since.",
    checks: checksPassed,
  },
  {
    result: "not_genuine",
    sentence: "This file differs from the one Politehnica University of Timișoara issued. Do not rely on it.",
    checks: [
      checksPassed[0],
      checksPassed[1],
      { label: "File is unchanged", detail: "The fingerprint does not match: the file was changed after issue", passed: false },
      { label: "Still valid on the ledger", passed: null },
    ],
  },
  {
    result: "revoked",
    sentence: "Politehnica University of Timișoara revoked this document on 12 December 2026.",
    checks: [
      checksPassed[0],
      checksPassed[1],
      checksPassed[2],
      { label: "Still valid on the ledger", detail: "Latest ledger record: revoked", passed: false },
    ],
  },
  {
    result: "expired",
    sentence: "This link stopped working on 17 December 2026. Ask Anna Schmidt for a new one.",
    checks: [],
  },
  {
    result: "cancelled",
    sentence: "Anna Schmidt stopped sharing these documents with XYZ GmbH. Ask Anna Schmidt for a new URL if you still need them.",
    checks: [],
  },
];

const certificate = {
  organisation: "Politehnica University of Timișoara",
  title: "MSc Software Engineering",
  holder: "Anna Schmidt",
  issuedOn: "2026-07-03T12:00:00Z",
  credentialId: "CRED-UPT-MSC-2026-0087",
};

export default function DesignPage() {
  return (
    <PageShell account={false}>
      <header className="grid max-w-2xl gap-3">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Design system</h1>
        <p className="text-base text-slate">
          Tokens and every feature component in its states. Everything in the product is built from these.
        </p>
      </header>

      <Section title="Colour" description="Text and background pairs meet WCAG AA (4.5:1).">
        <div className="grid gap-8">
          {colours.map((group) => (
            <div key={group.group} className="grid gap-3">
              <h3 className="text-base font-semibold text-ink">{group.group}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {group.items.map((c) => (
                  <div key={c.token} className="overflow-hidden rounded-lg border border-line bg-surface">
                    <div className="h-16 border-b border-line" style={{ background: `var(${c.token})` }} />
                    <div className="grid px-3 py-2">
                      <span className="text-sm font-medium text-ink">{c.name}</span>
                      <span className="font-mono text-xs text-slate">{c.hex}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="grid gap-3">
            <h3 className="text-base font-semibold text-ink">Status</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {statusPairs.map((s) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between rounded-lg px-4 py-3"
                  style={{ background: `var(${s.tint})`, color: `var(${s.text})` }}
                >
                  <span className="text-base font-semibold">{s.name}</span>
                  <span className="font-mono text-xs tabular-nums">{s.ratio}:1</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Type" description="Inter for interface text, Space Grotesk for headings and numbers, Fraunces only on certificates, JetBrains Mono for IDs.">
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <ol className="grid gap-4">
            {typeScale.map((t) => (
              <li key={t.px} className="grid grid-cols-[3rem_1fr] items-baseline gap-4 border-b border-line pb-4">
                <span className="font-mono text-xs text-slate tabular-nums">{t.px}</span>
                <span className={`${t.cls} ${t.px >= 20 ? "font-heading font-semibold tracking-tight" : ""} text-ink`}>
                  {t.sample}
                </span>
              </li>
            ))}
          </ol>
          <div className="grid content-start gap-4 rounded-xl border border-line bg-paper p-6">
            <p className="text-xs font-medium tracking-[0.08em] text-slate uppercase">Politehnica University of Timișoara</p>
            <p className="font-serif text-2xl text-ink">MSc Software Engineering</p>
            <p className="font-serif text-lg text-slate italic">Anna Schmidt</p>
            <p className="font-mono text-sm text-slate">CRED-UPT-MSC-2026-0087</p>
          </div>
        </div>
      </Section>

      <Section title="Spacing and radius" description="4 px base. Radius 10 for controls, 16 for cards, 24 for hero panels.">
        <div className="grid gap-8 lg:grid-cols-2">
          <ol className="grid gap-2">
            {[8, 12, 16, 24, 32, 48, 64].map((px) => (
              <li key={px} className="grid grid-cols-[3rem_1fr] items-center gap-4">
                <span className="font-mono text-xs text-slate tabular-nums">{px}</span>
                <span className="h-3 rounded-sm bg-brand" style={{ width: px * 2 }} />
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-end gap-6">
            {[
              { cls: "rounded-lg", label: "Control · 10" },
              { cls: "rounded-xl", label: "Card · 16" },
              { cls: "rounded-2xl", label: "Hero · 24" },
            ].map((r) => (
              <div key={r.cls} className="grid gap-2">
                <div className={`${r.cls} size-24 border border-line bg-surface`} />
                <span className="text-xs text-slate">{r.label}</span>
              </div>
            ))}
            <div className="grid gap-2">
              <div className="size-24 rounded-xl border border-line bg-surface shadow-md" />
              <span className="text-xs text-slate">The one shadow</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Controls" description="shadcn components on the CREDENTIA tokens.">
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <ControlsDemo />
        </div>
      </Section>

      <Section title="Status badges" description="One component for documents, links and organisations.">
        <div className="flex flex-wrap gap-3">
          {(Object.keys(statuses) as Status[]).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </Section>

      <Section title="Certificate preview card" description="Plain, with actions, revoked, and loading.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <CertificateCard {...certificate} />
          <CertificateCard
            {...certificate}
            title="BSc Computer Science"
            issuedOn="2024-07-05T12:00:00Z"
            credentialId="CRED-UPT-BSC-2024-0412"
            footer={
              <>
                <StatusBadge status="verified" />
                <Button variant="ghost" size="icon-lg" className="ml-auto" aria-label="Download copy">
                  <Download className="text-slate" />
                </Button>
                <Button size="lg">
                  <Share2 /> Share
                </Button>
              </>
            }
          />
          <CertificateCard
            {...certificate}
            title="Participant, E³UDRES² Hackathon 2026"
            holder="Max Weber"
            issuedOn="2026-12-11T12:00:00Z"
            credentialId="CRED-UPT-HACK-2026-1044"
            inactive
            footer={<StatusBadge status="revoked" />}
          />
          <CertificateCardSkeleton />
        </div>
      </Section>

      <Section title="My documents" description="Select cards for one URL, or share or download a single document. Revoked documents cannot be shared.">
        <MyDocuments
          documents={[
            { id: "CRED-UPT-MSC-2026-0087", title: "MSc Software Engineering", holderName: "Anna Schmidt", issuedAt: "2026-07-03T12:00:00Z", status: "valid", organisation: "Politehnica University of Timișoara" },
            { id: "CRED-NOVA-EXP-2026-0007", title: "Experience letter, Junior Software Engineer", holderName: "Anna Schmidt", issuedAt: "2026-09-30T12:00:00Z", status: "valid", organisation: "Nova Software SRL" },
            { id: "CRED-UPT-HACK-2026-1044", title: "Participant, E³UDRES² Hackathon 2026", holderName: "Anna Schmidt", issuedAt: "2026-12-10T12:00:00Z", status: "revoked", organisation: "Politehnica University of Timișoara" },
          ]}
        />
      </Section>

      <Section title="Shared URLs" description="Active, expired and cancelled, with the QR code shown when a URL is created.">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          <SharesList
            shares={[
              { id: "SHR-XYZ-7F3A", recipient: "XYZ GmbH", state: "active", timeLeft: "1 day 6 h", expiresAt: "2026-12-12T07:00:00Z", openCount: 3, lastOpenedAt: "2026-12-10T14:20:00Z", documents: [{ id: "a", title: "MSc Software Engineering" }, { id: "b", title: "Experience letter" }] },
              { id: "SHR-ACM-0B12", recipient: "Acme Romania", state: "expired", timeLeft: "", expiresAt: "2026-12-01T07:00:00Z", openCount: 1, lastOpenedAt: "2026-11-30T09:05:00Z", documents: [{ id: "c", title: "BSc Computer Science" }] },
              { id: "SHR-BLU-44C0", recipient: "Blue Labs", state: "cancelled", timeLeft: "", expiresAt: "2026-12-20T07:00:00Z", openCount: 0, lastOpenedAt: null, documents: [{ id: "a", title: "MSc Software Engineering" }] },
            ]}
          />
          <QrCode value="http://localhost:3000/s/demo-token-for-the-design-page" label="Sample QR code" className="mx-auto size-44 rounded-lg border border-line p-2" />
        </div>
      </Section>

      <Section title="Verification result" description="Banner, checks and trust strip for each outcome.">
        <div className="grid gap-8">
          {banners.map((b) => (
            <ResultBanner
              key={b.result}
              result={b.result}
              sentence={b.sentence}
              footer={
                b.result === "expired" || b.result === "cancelled" ? undefined : (
                  <TrustStrip items={["Checked by CREDENTIA", "Signature ES256", "Ledger L-71820", "Fingerprint 9e07…c3f2"]} />
                )
              }
            >
              {b.checks.length > 0 && <CheckList checks={b.checks} />}
            </ResultBanner>
          ))}
        </div>
      </Section>

      <Section title="IDs and fingerprints" description="Monospace, shortened in the middle, with a copy button.">
        <div className="grid max-w-md gap-3">
          <CopyValue value="CRED-UPT-MSC-2026-0087" label="Credential ID" />
          <CopyValue value="9e07a1d4c2f88b31e5a7d9c0f2b6e4a8d1c3f5e7a9b0c2d4e6f8a1b3c5d7e9f1c3f2" label="Fingerprint" shorten />
        </div>
      </Section>

      <Section title="View-only viewer" description="Pages, loading and error.">
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <DocumentViewer
            state="ready"
            watermark="Shared with XYZ GmbH · 10 Dec 2026 · view only"
            pages={[
              { src: "/design/sample-page.svg", width: 1190, height: 1684 },
              { src: "/design/sample-page.svg?2", width: 1190, height: 1684 },
            ]}
          />
          <div className="grid content-start gap-8">
            <DocumentViewer state="loading" watermark="" />
            <DocumentViewer state="error" watermark="" />
          </div>
        </div>
      </Section>

      <Section title="Empty and error states" description="Say what happened and what to do next.">
        <div className="grid gap-6 md:grid-cols-2">
          <EmptyState
            icon={Inbox}
            title="No documents yet"
            description="When an organisation issues a document to anna.schmidt@gmail.demo, it appears here."
          />
          <EmptyState
            tone="error"
            icon={Inbox}
            title="Your documents could not be loaded"
            description="Check your connection and reload the page."
            action={<Button size="lg" variant="outline">Reload</Button>}
          />
        </div>
      </Section>
    </PageShell>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="mt-16 grid gap-6 border-t border-line pt-10">
      <div className="grid gap-1">
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
        <p className="text-sm text-slate">{description}</p>
      </div>
      {children}
    </section>
  );
}
