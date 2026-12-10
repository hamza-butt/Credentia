"use client";

import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DroppedPdf = { file: File; pageCount: number; thumbnail: string };

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Large drop zone for one PDF. `inspect` turns the file into a page count and thumbnail (the server renders it);
 * its error message is shown in place.
 */
export function PdfDropZone({
  value,
  onChange,
  inspect,
}: {
  value: DroppedPdf | null;
  onChange: (pdf: DroppedPdf | null) => void;
  inspect: (file: File) => Promise<{ pageCount: number; thumbnail: string }>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF files can be issued.");
    if (file.size > MAX_BYTES) return setError("The PDF is larger than 10 MB.");
    setBusy(true);
    try {
      onChange({ file, ...(await inspect(file)) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="flex h-full min-h-72 gap-4 rounded-xl border border-line bg-canvas p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL thumbnail */}
        <img src={value.thumbnail} alt="First page of the PDF" className="h-auto w-28 self-start rounded-sm border border-line bg-surface shadow-md sm:w-36" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex items-start gap-2 font-medium break-all text-ink">
            <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
            {value.file.name}
          </p>
          <p className="mt-1 text-sm text-slate tabular-nums">
            {value.pageCount} {value.pageCount === 1 ? "page" : "pages"} · {(value.file.size / 1024).toFixed(0)} KB
          </p>
          <p className="mt-3 text-sm text-slate">The verification tag and QR code are added to every page when you issue it.</p>
          <Button variant="outline" size="lg" className="mt-auto self-start" onClick={() => onChange(null)}>
            <X /> Choose another file
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid h-full gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
        aria-describedby={error ? "pdf-error" : undefined}
        className={cn(
          "flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 text-center transition-colors duration-200",
          "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          over ? "border-brand bg-brand-tint" : "border-line bg-canvas hover:border-brand",
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-surface text-brand">
          {busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <UploadCloud aria-hidden className="size-5" />}
        </span>
        <span className="text-base font-medium text-ink">{busy ? "Reading the PDF…" : "Drop the PDF here"}</span>
        <span className="text-sm text-slate">or click to choose a file · one PDF, up to 10 MB</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label="PDF file"
        data-testid="pdf-input"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error && (
        <p id="pdf-error" role="alert" className="text-sm text-not-genuine">
          {error}
        </p>
      )}
    </div>
  );
}
