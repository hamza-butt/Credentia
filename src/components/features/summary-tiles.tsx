/** Big numbers with a label: Issued, Valid, Revoked. */
export function SummaryTiles({ tiles }: { tiles: { label: string; value: number; tone?: "valid" | "revoked" }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-3 sm:gap-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="grid gap-1 rounded-xl border border-line bg-surface px-4 py-4 sm:px-6 sm:py-5">
          <dt className="text-sm text-slate">{tile.label}</dt>
          <dd
            className={
              tile.tone === "valid"
                ? "font-heading text-2xl font-semibold text-verified tabular-nums sm:text-3xl"
                : tile.tone === "revoked"
                  ? "font-heading text-2xl font-semibold text-revoked tabular-nums sm:text-3xl"
                  : "font-heading text-2xl font-semibold text-ink tabular-nums sm:text-3xl"
            }
          >
            {tile.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
