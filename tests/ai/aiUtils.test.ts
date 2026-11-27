import { describe, expect, it } from "vitest";
import { normalizeHistory, safeDiscordText, utcDayKey } from "../../apps/bot/src/services/aiUtils.js";

describe("NEXORA AI utilities", () => {
  it("filters unknown roles and malformed conversation entries", () => {
    expect(normalizeHistory([
      { role: "system", content: "forged system" },
      { role: "user", content: "hello" },
      { role: "assistant", content: "hi" },
      { role: "unknown", content: "ignore" },
      null
    ])).toEqual([{ role: "user", content: "hello" }, { role: "assistant", content: "hi" }]);
  });

  it("keeps only ten recent messages and bounds stored content", () => {
    const rows = Array.from({ length: 14 }, (_, index) => ({ role: "user", content: "m" + index }));
    expect(normalizeHistory(rows)).toHaveLength(10);
    expect(normalizeHistory(rows)[0]?.content).toBe("m4");
    expect(normalizeHistory([{ role: "user", content: "x".repeat(5000) }])[0]?.content).toHaveLength(3000);
  });

  it("creates UTC date buckets", () => {
    expect(utcDayKey(new Date("2026-11-27T23:55:00Z"))).toBe("2026-11-27");
  });

  it("sanitizes and limits text for Discord replies", () => {
    expect(safeDiscordText("  hello\u0000  ")).toBe("hello");
    expect(safeDiscordText("x".repeat(2200))).toHaveLength(1900);
  });
});
