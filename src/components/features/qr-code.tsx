import QRCode from "qrcode";
import { cn } from "@/lib/utils";

/** A crisp, vector QR code (one SVG path), with a quiet zone of 2 modules. */
export function QrCode({ value, label, className }: { value: string; label: string; className?: string }) {
  const { size, data } = QRCode.create(value, { errorCorrectionLevel: "M" }).modules;
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (data[y * size + x]) path += `M${x + 2} ${y + 2}h1v1h-1z`;
  }
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" className={cn("bg-surface text-ink", className)}>
      <path d={path} fill="currentColor" />
    </svg>
  );
}
