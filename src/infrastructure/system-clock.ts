import "server-only";
import type { Clock } from "@/domain/ports/clock";

export class SystemClock implements Clock {
  now() {
    return new Date();
  }
}
