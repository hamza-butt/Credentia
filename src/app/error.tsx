"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/features/empty-state";
import { Button } from "@/components/ui/button";

/** The error state for every page: what happened, and a way to try again. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-4 py-12 sm:px-6">
      <EmptyState
        tone="error"
        icon={TriangleAlert}
        title="This page could not be loaded"
        description="Something went wrong on our side. Your documents are safe. Try again in a moment."
        action={
          <Button variant="outline" size="lg" onClick={() => retry()}>
            <RotateCw /> Try again
          </Button>
        }
      />
    </main>
  );
}
