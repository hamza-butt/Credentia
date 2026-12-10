import { cn } from "@/lib/utils";

// Scalloped rosette: 24 arcs between an inner and an outer radius, centred at 50,50.
const PETALS = 24;
const point = (angle: number, radius: number) =>
  `${(50 + radius * Math.cos(angle)).toFixed(2)} ${(50 + radius * Math.sin(angle)).toFixed(2)}`;
const ROSETTE =
  `M ${point(0, 44)} ` +
  Array.from({ length: PETALS }, (_, i) => {
    const step = (2 * Math.PI) / PETALS;
    return `Q ${point(i * step + step / 2, 50)} ${point((i + 1) * step, 44)}`;
  }).join(" ") +
  " Z";

/** The CREDENTIA seal mark, in brand teal by default. Decorative. */
export function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("size-12 text-brand", className)}>
      <path d={ROSETTE} fill="currentColor" fillOpacity={0.08} stroke="currentColor" strokeWidth={1.5} />
      <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" strokeWidth={0.75} strokeDasharray="1.5 2.5" />
      <path
        d="M37 51 l9 9 l17 -19"
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
