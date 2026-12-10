"use client";

import { Download, Link2, LoaderCircle, Share2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CertificateCard } from "@/components/features/certificate-card";
import { ShareDialog, type ShareableDocument } from "@/components/features/share-dialog";
import { StatusBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type MyDocument = {
  id: string;
  title: string;
  holderName: string;
  issuedAt: string | Date;
  status: "valid" | "revoked";
  organisation: string;
};

/** The holder's documents as certificate cards: select several, or share or download one. */
export function MyDocuments({ documents }: { documents: MyDocument[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [sharing, setSharing] = useState<ShareableDocument[] | null>(null);

  const toggle = (id: string, on: boolean) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const toShareable = (d: MyDocument): ShareableDocument => ({ id: d.id, title: d.title, organisation: d.organisation });
  const selectedDocuments = documents.filter((d) => selected.includes(d.id));

  return (
    <>
      <ul className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${selected.length ? "pb-28" : ""}`}>
        {documents.map((d) => {
          const revoked = d.status === "revoked";
          const isSelected = selected.includes(d.id);
          return (
            <li key={d.id} className="grid">
              <CertificateCard
                organisation={d.organisation}
                title={d.title}
                holder={d.holderName}
                issuedOn={d.issuedAt}
                credentialId={d.id}
                selected={isSelected}
                inactive={revoked}
                corner={
                  !revoked && (
                    <label className="-m-3 grid size-11 shrink-0 cursor-pointer place-items-center">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(on) => toggle(d.id, on)}
                        aria-label={`Select ${d.title}`}
                        className="size-5 border-slate/50 bg-surface"
                      />
                    </label>
                  )
                }
                footer={
                  <>
                    <StatusBadge status={revoked ? "revoked" : "verified"} />
                    <div className="ml-auto flex items-center gap-1">
                      <DownloadCopy document={d} />
                      {!revoked && (
                        <Button size="lg" className="h-10 px-4" onClick={() => setSharing([toShareable(d)])}>
                          <Share2 /> Share
                        </Button>
                      )}
                    </div>
                  </>
                }
              />
            </li>
          );
        })}
      </ul>

      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 px-4 sm:bottom-6">
          <div
            role="region"
            aria-label="Selection"
            className="mx-auto flex w-full max-w-xl animate-rise-in items-center gap-3 rounded-xl border border-line bg-surface p-2 pl-4 shadow-md"
          >
            <p className="flex-1 text-sm font-medium whitespace-nowrap text-ink" aria-live="polite">
              {selected.length} <span className="max-sm:sr-only">{selected.length === 1 ? "document" : "documents"}</span> selected
            </p>
            <Button variant="ghost" size="lg" className="h-11" onClick={() => setSelected([])}>
              <X /> <span className="max-sm:sr-only">Clear</span>
            </Button>
            <Button size="lg" className="h-11 px-5" onClick={() => setSharing(selectedDocuments.map(toShareable))}>
              <Link2 /> Generate URL
            </Button>
          </div>
        </div>
      )}

      <ShareDialog
        documents={sharing ?? []}
        open={sharing !== null}
        onOpenChange={(open) => !open && setSharing(null)}
        onShared={() => setSelected([])}
      />
    </>
  );
}

/** Fetched rather than linked, so an error becomes a toast instead of a JSON page. */
function DownloadCopy({ document: d }: { document: MyDocument }) {
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      const response = await fetch(`/api/me/documents/${encodeURIComponent(d.id)}/download`);
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error?.message ?? "The copy could not be downloaded. Try again.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(window.document.createElement("a"), { href: url, download: `${d.id}.pdf` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="ghost" size="icon-lg" className="size-10 text-slate" onClick={download} disabled={pending} aria-label={`Download copy of ${d.title}`} />
        }
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <Download />}
      </TooltipTrigger>
      <TooltipContent>Download copy · verifiable by its QR code</TooltipContent>
    </Tooltip>
  );
}
