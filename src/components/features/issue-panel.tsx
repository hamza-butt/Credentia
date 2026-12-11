"use client";

import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { CredentialSummary } from "@/application/views";
import { CertificateCard } from "@/components/features/certificate-card";
import { FormField } from "@/components/features/form-field";
import { ISSUE_STEPS, IssueProgress } from "@/components/features/issue-progress";
import { type DroppedPdf, PdfDropZone } from "@/components/features/pdf-drop-zone";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { callApi } from "@/lib/api-client";
import { CREDENTIAL_TYPE_LABELS } from "@/lib/labels";
import { CopyValue } from "@/components/features/copy-value";

const types = Object.entries(CREDENTIAL_TYPE_LABELS).map(([value, label]) => ({ value, label }));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const empty = { recipientEmail: "", recipientName: "", title: "", type: "" };

type Phase = { name: "edit" } | { name: "confirm" } | { name: "issuing"; step: number } | { name: "done"; credential: CredentialSummary; emailSent: boolean } | { name: "failed"; message: string };

/** The hero of the organisation page: drop a PDF, fill four fields, confirm, issue. */
export function IssuePanel({ organisationName }: { organisationName: string }) {
  const router = useRouter();
  const [pdf, setPdf] = useState<DroppedPdf | null>(null);
  const [fields, setFields] = useState(empty);
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState<Phase>({ name: "edit" });

  const errors = {
    recipientEmail: !EMAIL.test(fields.recipientEmail.trim()) ? "Enter the recipient's full email address." : undefined,
    recipientName: fields.recipientName.trim() ? undefined : "Enter the recipient's name.",
    title: fields.title.trim() ? undefined : "Enter the document title.",
    type: fields.type ? undefined : "Choose a type.",
  };
  const valid = pdf && !Object.values(errors).some(Boolean);
  const set = (key: keyof typeof empty) => (value: string) => setFields((f) => ({ ...f, [key]: value }));

  // The server does all four steps in one request; the indicator walks through them while it runs.
  const issuing = phase.name === "issuing";
  useEffect(() => {
    if (!issuing) return;
    const timer = setInterval(
      () => setPhase((p) => (p.name === "issuing" && p.step < ISSUE_STEPS.length - 1 ? { ...p, step: p.step + 1 } : p)),
      450,
    );
    return () => clearInterval(timer);
  }, [issuing]);

  async function issue() {
    if (!pdf) return;
    setPhase({ name: "issuing", step: 0 });
    const form = new FormData();
    form.set("file", pdf.file);
    Object.entries(fields).forEach(([k, v]) => form.set(k, v));
    try {
      const result = await callApi<{ credential: CredentialSummary; emailSent: boolean }>("/api/org/issue", { form });
      setPhase({ name: "done", credential: result.credential, emailSent: result.emailSent });
      toast.success(`Issued ${result.credential.id}`);
      router.refresh();
    } catch (e) {
      setPhase({ name: "failed", message: (e as Error).message });
    }
  }

  function reset() {
    setPdf(null);
    setFields(empty);
    setTouched(false);
    setPhase({ name: "edit" });
  }

  const dialogOpen = phase.name !== "edit";
  const typeLabel = types.find((t) => t.value === fields.type)?.label;

  return (
    <section aria-labelledby="issue-heading" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <div className="grid gap-1">
        <h2 id="issue-heading" className="text-xl font-semibold text-ink">
          Issue a document
        </h2>
        <p className="text-sm text-slate">One PDF to one person. The email address is what links it to them.</p>
      </div>

      <form
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (valid) setPhase({ name: "confirm" });
        }}
      >
        <PdfDropZone
          value={pdf}
          onChange={setPdf}
          inspect={(file) => {
            const form = new FormData();
            form.set("file", file);
            return callApi("/api/org/preview", { form });
          }}
        />
        <div className="grid content-start gap-5">
          <FormField id="recipientEmail" label="Recipient email" error={touched ? errors.recipientEmail : undefined}>
            <Input
              id="recipientEmail"
              type="email"
              autoComplete="off"
              value={fields.recipientEmail}
              onChange={(e) => set("recipientEmail")(e.target.value)}
              aria-invalid={touched && !!errors.recipientEmail}
              placeholder="e.g. hamza.butt@gmail.demo"
              className="h-10"
            />
          </FormField>
          <FormField id="recipientName" label="Recipient name" error={touched ? errors.recipientName : undefined}>
            <Input id="recipientName" value={fields.recipientName} onChange={(e) => set("recipientName")(e.target.value)} aria-invalid={touched && !!errors.recipientName} className="h-10" />
          </FormField>
          <FormField id="title" label="Title" error={touched ? errors.title : undefined}>
            <Input id="title" value={fields.title} onChange={(e) => set("title")(e.target.value)} aria-invalid={touched && !!errors.title} placeholder="e.g. MSc Global Software Development" className="h-10" />
          </FormField>
          <FormField id="type" label="Type" error={touched ? errors.type : undefined}>
            <Select items={types} value={fields.type || null} onValueChange={(v) => set("type")(String(v ?? ""))}>
              <SelectTrigger id="type" className="h-10 w-full" aria-invalid={touched && !!errors.type}>
                <SelectValue placeholder="Choose a type" />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          {touched && !pdf && <p className="text-sm text-not-genuine">Add the PDF first.</p>}
          <Button type="submit" size="lg" className="h-12 text-base">
            Issue document
          </Button>
        </div>
      </form>

      <Dialog open={dialogOpen} onOpenChange={(open) => {
          if (open || issuing) return;
          if (phase.name === "done") reset();
          else setPhase({ name: "edit" });
        }}>
        <DialogContent showCloseButton={!issuing} className="gap-6 p-6 sm:max-w-lg">
          {phase.name === "confirm" && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-medium text-slate">Issue to</DialogTitle>
                <DialogDescription className="font-heading text-xl font-semibold break-all text-ink sm:text-2xl">
                  {fields.recipientEmail.trim().toLowerCase()}?
                </DialogDescription>
              </DialogHeader>
              <CertificateCard
                organisation={organisationName}
                title={fields.title.trim()}
                holder={fields.recipientName.trim()}
                issuedOn={new Date()}
                credentialId="ID assigned on issue"
              />
              <p className="text-sm text-slate">
                {typeLabel} · {pdf?.pageCount} {pdf?.pageCount === 1 ? "page" : "pages"}. Check the email: only this address can
                see the document. A mistake can only be fixed by revoking and issuing again.
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" size="lg" className="h-11" onClick={() => setPhase({ name: "edit" })}>
                  Edit
                </Button>
                <Button size="lg" className="h-11 px-6" onClick={issue}>
                  Issue
                </Button>
              </div>
            </>
          )}
          {phase.name === "issuing" && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold">Issuing to {fields.recipientEmail.trim().toLowerCase()}</DialogTitle>
                <DialogDescription>Stamping, signing with your digital stamp, encrypting and delivering.</DialogDescription>
              </DialogHeader>
              <IssueProgress current={phase.step} />
            </>
          )}
          {phase.name === "done" && (
            <>
              <div className="grid justify-items-start gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-verified-tint text-verified">
                  <CircleCheck aria-hidden className="size-6" />
                </span>
                <DialogTitle className="text-xl font-semibold">Issued</DialogTitle>
                <DialogDescription>
                  {phase.credential.title} is now available to {phase.credential.holderEmail}.{" "}
                  {phase.emailSent ? "We sent them an email." : "The email could not be sent; they will see it when they sign in."}
                </DialogDescription>
              </div>
              <IssueProgress current={ISSUE_STEPS.length} />
              <CopyValue value={phase.credential.id} label="Credential ID" />
              <Button size="lg" className="h-11" onClick={reset}>
                Issue another
              </Button>
            </>
          )}
          {phase.name === "failed" && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold">The document was not issued</DialogTitle>
                <DialogDescription className="text-not-genuine">{phase.message}</DialogDescription>
              </DialogHeader>
              <Button variant="outline" size="lg" className="h-11" onClick={() => setPhase({ name: "edit" })}>
                Back to the form
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
