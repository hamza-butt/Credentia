"use client";

import { FileSearch, LoaderCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import type { CheckOutcome } from "@/application/check-document";
import { CheckResult } from "@/components/features/check-result";
import { Button } from "@/components/ui/button";
import { callApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type State =
  | { name: "idle"; error?: string }
  | { name: "checking"; fileName: string }
  | { name: "done"; fileName: string; fingerprint: string; outcome: CheckOutcome };

async function sha256Hex(file: File) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Drop a PDF: its SHA-256 is computed here, in the browser, and only that fingerprint is sent. */
export function CheckFile() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [state, setState] = useState<State>({ name: "idle" });

  async function check(file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return setState({ name: "idle", error: "Choose a PDF file. CREDENTIA documents are always PDFs." });
    }
    setState({ name: "checking", fileName: file.name });
    try {
      const fingerprint = await sha256Hex(file);
      const outcome = await callApi<CheckOutcome>(`/api/check-file/${fingerprint}`);
      setState({ name: "done", fileName: file.name, fingerprint, outcome });
    } catch (e) {
      setState({ name: "idle", error: (e as Error).message });
    }
  }

  if (state.name === "done") {
    return (
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-slate">
            Result for <span className="font-medium break-all text-ink">{state.fileName}</span>
          </p>
          <Button variant="outline" size="lg" className="h-10" onClick={() => setState({ name: "idle" })}>
            <RotateCcw /> Check another file
          </Button>
        </div>
        <CheckResult outcome={state.outcome} source="file" fingerprint={state.fingerprint} />
      </div>
    );
  }

  const checking = state.name === "checking";
  return (
    <div className="grid gap-3">
      <button
        type="button"
        disabled={checking}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          check(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate/30 bg-surface px-6 py-12 text-center transition-colors duration-200 ease-out",
          "hover:border-brand/60 focus-visible:border-brand focus-visible:outline-none",
          over && "border-brand bg-brand-tint",
        )}
      >
        <span className="grid size-14 place-items-center rounded-full bg-brand-tint text-brand">
          {checking ? <LoaderCircle aria-hidden className="size-6 animate-spin" /> : <FileSearch aria-hidden className="size-6" />}
        </span>
        {checking ? (
          <span role="status" className="text-lg font-medium text-ink">
            Checking {state.fileName}…
          </span>
        ) : (
          <>
            <span className="font-heading text-xl font-semibold text-ink">Drop a PDF here</span>
            <span className="text-sm text-slate">or click to choose a file</span>
          </>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label="PDF to check"
        data-testid="check-input"
        onChange={(e) => {
          check(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {state.name === "idle" && state.error && (
        <p role="alert" className="text-sm text-not-genuine">
          {state.error}
        </p>
      )}
      <p className="flex items-center justify-center gap-2 text-sm text-slate">
        <ShieldCheck aria-hidden className="size-4 text-brand" />
        Your file never leaves your device: only its fingerprint is sent.
      </p>
    </div>
  );
}
