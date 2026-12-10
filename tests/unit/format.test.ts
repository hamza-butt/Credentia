import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatDateTimeFull, formatTimeLeft, shortenMiddle } from "@/lib/format";

describe("formatDate", () => {
  it("writes a human date in Romanian time", () => {
    expect(formatDate("2026-07-03T12:00:00Z")).toBe("3 July 2026");
    expect(formatDate(new Date("2026-12-10T22:30:00Z"))).toBe("11 December 2026");
    expect(formatDateTime("2026-12-10T18:49:00Z")).toBe("10 Dec, 20:49");
  });
});

describe("shortenMiddle", () => {
  it("keeps short values whole and shortens long ones", () => {
    expect(shortenMiddle("CRED-UPT-MSC", 6, 4)).toBe("CRED-U…-MSC");
    expect(shortenMiddle("abcdefghijk", 6, 4)).toBe("abcdefghijk");
    expect(shortenMiddle("9e07a1b2c3d4e5f6", 4, 4)).toBe("9e07…e5f6");
  });
});

describe("formatTimeLeft", () => {
  const now = new Date("2026-12-10T09:00:00Z");
  const after = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  it("counts down in days, hours and minutes", () => {
    expect(formatTimeLeft(after(30 * 60), now)).toBe("1 day 6 h");
    expect(formatTimeLeft(after(48 * 60), now)).toBe("2 days");
    expect(formatTimeLeft(after(5 * 60 + 12), now)).toBe("5 h 12 min");
    expect(formatTimeLeft(after(120), now)).toBe("2 h");
    expect(formatTimeLeft(after(12), now)).toBe("12 min");
    expect(formatTimeLeft(after(-5), now)).toBe("less than a minute");
    expect(formatDateTimeFull("2026-12-17T07:00:00Z")).toBe("17 Dec 2026, 09:00");
  });
});
