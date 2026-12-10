"use client";

import { Check, Copy, EyeOff, FileText, Link2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/features/form-field";
import { QrCode } from "@/components/features/qr-code";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { callApi } from "@/lib/api-client";
import { formatDateTimeFull } from "@/lib/format";

export type ShareableDocument = { id: string; title: string; organisation: string };

type Created = { shareId: string; url: string; recipient: string; expiresAt: string };

const NAME_MISSING = "Enter the company's name.";

const DURATIONS = [
  { days: 1, label: "1 day" },
  { days: 2, label: "2 days" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;

/** Step 1: company and duration. Step 2: the URL (shown only this once), its QR code and expiry. */
export function ShareDialog({
  documents,
  open,
  onOpenChange,
  onShared,
}: {
  documents: ShareableDocument[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once the URL exists, e.g. to clear the selection. */
  onShared?: () => void;
}) {
  const [recipient, setRecipient] = useState("");
  const [days, setDays] = useState<number>(7);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  function change(next: boolean) {
    if (pending) return;
    onOpenChange(next);
    if (!next) {
      // Start fresh next time; the URL cannot be shown again (only its hash is stored).
      setRecipient("");
      setDays(7);
      setError(null);
      setCreated(null);
    }
  }

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    if (!recipient.trim()) return setError(NAME_MISSING);
    setPending(true);
    setError(null);
    try {
      const result = await callApi<Created>("/api/me/shares", {
        json: { credentialIds: documents.map((d) => d.id), recipient: recipient.trim(), expiresInDays: days },
      });
      setCreated(result);
      onShared?.();
      toast.success(`URL generated for ${result.recipient}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.url);
      setCopied(true);
      toast.success("URL copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the URL. Select it and copy it by hand.");
    }
  }

  const count = `${documents.length} ${documents.length === 1 ? "document" : "documents"}`;

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent showCloseButton={!pending} className="gap-6 p-6 sm:max-w-lg">
        {!created ? (
          <form onSubmit={generate} className="grid gap-6" noValidate>
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">Share {count}</DialogTitle>
              <DialogDescription>The company opens one URL. It sees the four checks and a view-only copy.</DialogDescription>
            </DialogHeader>

            <ul aria-label="Selected documents" className="flex flex-wrap gap-2">
              {documents.map((d) => (
                <li key={d.id} className="flex max-w-full items-start gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-sm">
                  <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
                  <span className="min-w-0">
                    <span className="text-ink">{d.title}</span> <span className="text-slate">{d.organisation}</span>
                  </span>
                </li>
              ))}
            </ul>

            <FormField id="share-recipient" label="Company name">
              <Input
                id="share-recipient"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. XYZ GmbH"
                maxLength={120}
                autoComplete="organization"
                aria-invalid={error === NAME_MISSING}
                className="h-10"
              />
            </FormField>

            <div className="grid gap-2">
              <p id="share-duration" className="text-sm font-medium text-ink">
                The URL works for
              </p>
              <ToggleGroup
                aria-labelledby="share-duration"
                value={[String(days)]}
                onValueChange={(v) => v.length && setDays(Number(v[0]))}
                variant="outline"
                spacing={0}
                className="grid w-full grid-cols-4 bg-surface"
              >
                {DURATIONS.map((d) => (
                  <ToggleGroupItem key={d.days} value={String(d.days)} className="h-10 data-pressed:bg-brand-tint data-pressed:text-brand">
                    {d.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-not-genuine-tint px-3 py-2.5 text-sm text-not-genuine">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => change(false)} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" size="lg" className="h-11 px-6" disabled={pending}>
                <Link2 /> {pending ? "Generating URL…" : "Generate URL"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid animate-rise-in gap-6">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">URL ready for {created.recipient}</DialogTitle>
              <DialogDescription>Send the URL or let them scan the code. It is shown only now: copy it before you close this window.</DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
              <QrCode value={created.url} label={`QR code for the URL shared with ${created.recipient}`} className="mx-auto size-44 rounded-lg border border-line p-2" />
              <div className="grid min-w-0 gap-3">
                <div className="flex items-start gap-2 rounded-lg border border-line bg-canvas p-3">
                  <p data-testid="share-url" className="min-w-0 flex-1 font-mono text-xs break-all text-ink">
                    {created.url}
                  </p>
                  <Button variant="outline" size="icon-lg" onClick={copy} aria-label="Copy URL" className="shrink-0">
                    {copied ? <Check className="text-verified" /> : <Copy />}
                  </Button>
                </div>
                <dl className="grid gap-1 text-sm">
                  <dt className="text-slate">Expires on</dt>
                  <dd className="font-medium text-ink tabular-nums">{formatDateTimeFull(created.expiresAt)}</dd>
                </dl>
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-lg bg-brand-tint px-3 py-2.5 text-sm text-brand">
              <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" />
              View only: the company cannot download these documents.
            </p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Link href="/me/shares" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11" })}>
                See shared URLs
              </Link>
              <Button size="lg" className="h-11 px-6" onClick={() => change(false)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
