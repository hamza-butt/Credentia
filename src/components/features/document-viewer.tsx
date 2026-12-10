"use client";

import { Eye, FileX } from "lucide-react";
import { EmptyState } from "@/components/features/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type ViewerPage = { src: string; width: number; height: number };

type ViewerProps = {
  /** "Shared with XYZ GmbH · 15 Dec 2026 · view only" */
  watermark: string;
  /** Draw the watermark over the pages here too. Off when the server already drew it into the images. */
  overlay?: boolean;
  className?: string;
} & (
  | { state: "ready"; pages: ViewerPage[] }
  | { state: "loading"; pageCount?: number }
  | { state: "error"; message?: string }
);

const block = (e: { preventDefault(): void }) => e.preventDefault();

/**
 * View-only document viewer: server-rendered page images, a diagonal watermark, no download or print.
 * This stops casual saving and marks every view; it cannot stop screenshots.
 */
export function DocumentViewer(props: ViewerProps) {
  return (
    <div
      data-view-only
      onContextMenu={block}
      onDragStart={block}
      className={cn("relative rounded-xl bg-backdrop px-3 pt-3 pb-6 select-none sm:px-8 sm:pb-8", props.className)}
    >
      <div className="sticky top-3 z-10 flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">
          <Eye aria-hidden className="size-4" />
          View only
        </span>
      </div>

      <div className="mx-auto mt-3 grid max-w-3xl gap-6 print:hidden">
        {props.state === "ready" &&
          props.pages.map((page, i) => (
            <figure key={page.src} className="grid gap-2">
              <div className="relative overflow-hidden rounded-sm bg-surface shadow-md">
                {/* Plain img: pages come from a guarded route, not the Next image optimiser. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={page.src}
                  width={page.width}
                  height={page.height}
                  alt={`Page ${i + 1} of ${props.pages.length}`}
                  draggable={false}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="pointer-events-none block h-auto w-full"
                />
                {props.overlay !== false && <Watermark text={props.watermark} />}
              </div>
              <figcaption className="text-center text-xs text-slate tabular-nums">
                Page {i + 1} of {props.pages.length}
              </figcaption>
            </figure>
          ))}

        {props.state === "loading" && (
          <>
            {Array.from({ length: props.pageCount ?? 1 }, (_, i) => (
              <Skeleton key={i} className="aspect-[210/297] w-full rounded-sm bg-surface/70" />
            ))}
            <p role="status" className="text-center text-xs text-slate">
              Loading pages…
            </p>
          </>
        )}

        {props.state === "error" && (
          <EmptyState
            tone="error"
            icon={FileX}
            title="The pages could not be shown"
            description={props.message ?? "Reload the page. If the link has expired, ask the person who shared it for a new one."}
          />
        )}
      </div>

      <p className="hidden py-24 text-center text-base text-ink print:block">
        This document is view only and cannot be printed.
      </p>
    </div>
  );
}

function Watermark({ text }: { text: string }) {
  // Oversized rotated block of offset rows, so the text covers every part of the page.
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -inset-1/2 flex -rotate-[30deg] flex-col justify-around">
        {Array.from({ length: 14 }, (_, row) => (
          <p
            key={row}
            className="text-sm font-medium whitespace-nowrap text-ink/10 sm:text-lg"
            style={{ marginLeft: row % 2 ? "-8em" : 0 }}
          >
            {`${text}\u2003\u2003`.repeat(4)}
          </p>
        ))}
      </div>
    </div>
  );
}
