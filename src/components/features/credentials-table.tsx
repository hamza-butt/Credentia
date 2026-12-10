"use client";

import { Ban, Ellipsis, FileSearch, FileX, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { CredentialSummary } from "@/application/views";
import { EmptyState } from "@/components/features/empty-state";
import { StatusBadge } from "@/components/features/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { callApi } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

type Filter = "all" | "valid" | "revoked";

/** The organisation's issued documents: search, status filter and Revoke behind a confirmation. */
export function CredentialsTable({ credentials }: { credentials: CredentialSummary[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [revoking, setRevoking] = useState<CredentialSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return credentials.filter(
      (c) =>
        (filter === "all" || c.status === filter) &&
        (!q || [c.id, c.title, c.holderName, c.holderEmail].some((v) => v.toLowerCase().includes(q))),
    );
  }, [credentials, query, filter]);

  async function revoke() {
    if (!revoking) return;
    setBusy(true);
    try {
      await callApi(`/api/org/credentials/${encodeURIComponent(revoking.id)}/revoke`, { method: "POST" });
      toast.success(`${revoking.id} revoked`);
      setRevoking(null);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const menu = (c: CredentialSummary) => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`Actions for ${c.id}`} />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem render={<Link href={`/check?id=${encodeURIComponent(c.id)}`} />}>
          <FileSearch /> Open public check
        </DropdownMenuItem>
        {c.status === "valid" && (
          <DropdownMenuItem variant="destructive" onClick={() => setRevoking(c)}>
            <Ban /> Revoke
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <section aria-labelledby="credentials-heading" className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="credentials-heading" className="text-xl font-semibold text-ink">
          Issued documents
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, email, title or ID"
              aria-label="Search documents"
              className="h-10 bg-surface pl-9 sm:w-64"
            />
          </div>
          <ToggleGroup
            value={[filter]}
            onValueChange={(v) => v.length && setFilter(v[0] as Filter)}
            variant="outline"
            spacing={0}
            aria-label="Status"
            className="bg-surface"
          >
            {(["all", "valid", "revoked"] as const).map((f) => (
              <ToggleGroupItem key={f} value={f} className="h-10 px-3 capitalize data-pressed:bg-brand-tint data-pressed:text-brand">
                {f}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      {credentials.length === 0 ? (
        <EmptyState icon={FileX} title="No documents issued yet" description="Documents you issue appear here, with their status." />
      ) : shown.length === 0 ? (
        <EmptyState icon={Search} title="No documents match" description="Try another name, email or ID, or show all statuses." />
      ) : (
        <>
          {/* Desktop: table with a sticky header */}
          <div className="hidden max-h-[560px] overflow-auto rounded-xl border border-line bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_var(--line)]">
                <tr className="text-xs text-slate">
                  <th scope="col" className="px-5 py-3 font-medium">Document</th>
                  <th scope="col" className="px-5 py-3 font-medium">Recipient</th>
                  <th scope="col" className="px-5 py-3 font-medium">Issued</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-3 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((c) => (
                  <tr key={c.id} data-credential={c.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{c.title}</p>
                      <p className="font-mono text-xs text-slate">{c.id}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-ink">{c.holderName}</p>
                      <p className="text-xs text-slate">{c.holderEmail}</p>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-ink tabular-nums">{formatDate(c.issuedAt)}</td>
                    <td className="px-5 py-3"><StatusBadge status={c.status === "valid" ? "valid" : "revoked"} /></td>
                    <td className="px-3 py-3 text-right">{menu(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Phone: one card per document */}
          <ul className="grid gap-3 md:hidden">
            {shown.map((c) => (
              <li key={c.id} className="grid gap-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{c.title}</p>
                    <p className="font-mono text-xs break-all text-slate">{c.id}</p>
                  </div>
                  {menu(c)}
                </div>
                <p className="text-sm text-ink">
                  {c.holderName} <span className="text-slate">· {c.holderEmail}</span>
                </p>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={c.status === "valid" ? "valid" : "revoked"} />
                  <span className="text-xs text-slate tabular-nums">{formatDate(c.issuedAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={revoking !== null} onOpenChange={(open) => !open && !busy && setRevoking(null)}>
        <DialogContent className="gap-5 p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Revoke {revoking?.title}?</DialogTitle>
            <DialogDescription>
              Every URL that shares <span className="font-mono text-ink">{revoking?.id}</span> will show Revoked straight away,
              and the public check will report it as revoked. This cannot be undone. To correct a mistake, issue the
              document again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 p-4">
            <DialogClose render={<Button variant="outline" size="lg" />}>Keep it valid</DialogClose>
            <Button variant="destructive" size="lg" onClick={revoke} disabled={busy}>
              {busy ? "Revoking…" : "Revoke document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
