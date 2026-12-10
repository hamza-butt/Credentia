import Link from "next/link";
import { Seal } from "@/components/features/seal";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-ink">
      <Seal className="size-7" />
      <span className="font-heading text-lg font-semibold tracking-[0.08em]">CREDENTIA</span>
    </Link>
  );
}
