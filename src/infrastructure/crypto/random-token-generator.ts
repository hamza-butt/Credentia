import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import type { TokenGenerator } from "@/domain/ports/token-generator";

export class RandomTokenGenerator implements TokenGenerator {
  shareToken(): string {
    return randomBytes(32).toString("base64url");
  }

  randomInt(max: number): number {
    return randomInt(max);
  }
}
