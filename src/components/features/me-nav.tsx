import Link from "next/link";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/me", label: "Documents" },
  { href: "/me/shares", label: "Shared URLs" },
] as const;

/** Tabs between My documents and the shared URLs. */
export function MeNav({ current }: { current: (typeof ITEMS)[number]["href"] }) {
  return (
    <nav aria-label="My account" className="flex gap-6 border-b border-line">
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === current ? "page" : undefined}
          className={cn(
            "-mb-px flex h-11 items-center border-b-2 text-sm font-medium transition-colors duration-150",
            item.href === current ? "border-brand text-ink" : "border-transparent text-slate hover:text-ink",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
