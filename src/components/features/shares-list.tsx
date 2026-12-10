"use client";

import { Clock, Eye, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { callApi } from "@/lib/api-client";
import { formatDateTime, formatDateTimeFull } from "@/lib/format";

export type ShareRow = {
  id: string;
  recipient: string;
  state: "active" | "expired" | "cancelled";
  /** Pre-formatted on the server ("1 day 6 h"), so server and browser render the same text. */
  timeLeft: string;
  expiresAt: string | Date;
  openCount: number;
  lastOpenedAt: string | Date | null;
  documents: { id: string; title: string }[];
};

/** The holder's shared URLs: who, which documents, expiry, times opened, and Cancel. */
export function SharesList({ shares }: { shares: ShareRow[] }) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState<ShareRow | null>(null);
  const [pending, setPending] = useState(false);

  async function cancel() {
    if (!cancelling) return;
    setPending(true);
    try {
      await callApi(`/api/me/shares/${encodeURIComponent(cancelling.id)}/cancel`, { method: "POST" });
      toast.success(`Share cancelled: ${cancelling.recipient} can no longer open the URL`);
      setCancelling(null);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {shares.map((s) => (
          <li key={s.id} data-testid="share-row" className="grid gap-4 px-5 py-5 md:grid-cols-[minmax(0,1fr)_15rem_13rem] md:items-center">
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-heading text-lg font-semibold text-ink">{s.recipient}</p>
                <p className="font-mono text-xs text-slate">{s.id}</p>
              </div>
              <ul aria-label="Documents" className="flex flex-wrap gap-2">
                {s.documents.map((d) => (
                  <li key={d.id} className="flex max-w-full items-start gap-1.5 rounded-lg bg-canvas px-2.5 py-1 text-sm text-ink">
                    <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-slate" />
                    <span className="min-w-0">{d.title}</span>
                  </li>
                ))}
              </ul>
            </div>

            <dl className="grid gap-1.5 text-sm">
              <div className="flex items-center gap-2">
                <dt className="sr-only">Expiry</dt>
                <Clock aria-hidden className="size-4 shrink-0 text-slate" />
                <dd className="text-ink tabular-nums" title={`Expires on ${formatDateTimeFull(s.expiresAt)}`}>
                  {s.state === "active" ? `Expires in ${s.timeLeft}` : s.state === "expired" ? `Expired ${formatDateTime(s.expiresAt)}` : "Stopped by you"}
                </dd>
              </div>
              <div className="flex items-start gap-2">
                <dt className="sr-only">Times opened</dt>
                <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-slate" />
                <dd className="grid text-ink tabular-nums">
                  {s.openCount === 0 ? "Not opened yet" : `Opened ${s.openCount} ${s.openCount === 1 ? "time" : "times"}`}
                  {s.lastOpenedAt && <span className="text-xs text-slate">Last opened {formatDateTime(s.lastOpenedAt)}</span>}
                </dd>
              </div>
            </dl>

            <div className="flex items-center gap-3 md:justify-end">
              <StatusBadge status={s.state} />
              {s.state === "active" && (
                <Button variant="outline" size="lg" className="ml-auto h-10 md:ml-0" onClick={() => setCancelling(s)}>
                  Cancel URL
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={cancelling !== null} onOpenChange={(open) => !open && !pending && setCancelling(null)}>
        <DialogContent showCloseButton={!pending} className="gap-6 p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Cancel the URL for {cancelling?.recipient}?</DialogTitle>
            <DialogDescription>
              The URL stops working at once: {cancelling?.recipient} will see that it was cancelled. Your documents stay valid, and you can
              share them again with a new URL.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" size="lg" className="h-11" onClick={() => setCancelling(null)} disabled={pending}>
              Keep URL
            </Button>
            <Button variant="destructive" size="lg" className="h-11 px-5" onClick={cancel} disabled={pending}>
              {pending ? "Cancelling…" : "Cancel URL"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
