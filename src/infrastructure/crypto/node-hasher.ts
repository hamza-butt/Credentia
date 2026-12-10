import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Hasher } from "@/domain/ports/hasher";

export class NodeHasher implements Hasher {
  sha256Hex(data: Uint8Array | string): string {
    return createHash("sha256").update(data).digest("hex");
  }

  equalHex(a: string, b: string): boolean {
    const x = Buffer.from(a, "hex");
    const y = Buffer.from(b, "hex");
    return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
  }
}
