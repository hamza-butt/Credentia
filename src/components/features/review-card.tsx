"use client";

import { Check, Globe, Mail, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { OrganisationSummary } from "@/application/views";
import { OrganisationTypeLabel } from "@/components/features/organisation-type";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { callApi } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

/** One pending registration with Approve and Reject (with a reason). */
export function ReviewCard({ organisation }: { organisation: OrganisationSummary }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);

  async function approve() {
    setBusy("approve");
    try {
      await callApi(`/api/trust/organisations/${organisation.id}/approve`, { method: "POST" });
      toast.success(`${organisation.name} is verified and has its own digital stamp`);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  async function reject() {
    setBusy("reject");
    try {
      await callApi(`/api/trust/organisations/${organisation.id}/reject`, { json: { reason } });
      toast.success(`${organisation.name} was rejected`);
      setRejectOpen(false);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <article className="grid gap-5 rounded-xl border border-line bg-surface p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-end">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <OrganisationTypeLabel type={organisation.type} />
          <span className="text-xs text-slate tabular-nums">Registered {formatDate(organisation.createdAt)}</span>
        </div>
        <h3 className="text-lg font-semibold text-ink">{organisation.name}</h3>
        <dl className="grid gap-1.5 text-sm">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Website domain</dt>
            <Globe aria-hidden className="size-4 text-slate" />
            <dd className="font-mono text-ink">{organisation.domain}</dd>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <dt className="sr-only">Contact email</dt>
            <Mail aria-hidden className="size-4 text-slate" />
            <dd className="text-ink">{organisation.contactEmail}</dd>
            {organisation.contactMatchesDomain ? (
              <dd className="inline-flex items-center gap-1 text-xs text-verified">
                <Check aria-hidden className="size-4" /> matches the domain
              </dd>
            ) : (
              <dd className="inline-flex items-center gap-1 text-xs text-revoked">
                <TriangleAlert aria-hidden className="size-4" /> not at {organisation.domain}
              </dd>
            )}
          </div>
        </dl>
      </div>
      <div className="flex gap-2">
        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogTrigger render={<Button variant="outline" size="lg" className="h-11" disabled={busy !== null} />}>
            Reject
          </DialogTrigger>
          <DialogContent className="gap-5 p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Reject {organisation.name}?</DialogTitle>
              <DialogDescription>The organisation sees your reason and cannot issue documents.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor={`reason-${organisation.id}`}>Reason</Label>
              <Textarea
                id={`reason-${organisation.id}`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. The contact email could not be confirmed with the organisation."
                rows={3}
              />
            </div>
            <DialogFooter className="-mx-6 -mb-6 p-4">
              <DialogClose render={<Button variant="outline" size="lg" />}>Cancel</DialogClose>
              <Button variant="destructive" size="lg" onClick={reject} disabled={reason.trim().length < 3 || busy !== null}>
                {busy === "reject" ? "Rejecting…" : "Reject registration"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button size="lg" className="h-11 px-5" onClick={approve} disabled={busy !== null}>
          {busy === "approve" ? "Approving…" : "Approve"}
        </Button>
      </div>
    </article>
  );
}
