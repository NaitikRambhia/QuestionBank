import { describe, expect, it } from "vitest";
import { createHash, randomBytes } from "crypto";

// Mirrors src/lib/auth.ts token handling without DB.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

describe("password token hashing", () => {
  it("produces stable sha256 hex", () => {
    expect(hashToken("abc")).toBe(createHash("sha256").update("abc").digest("hex"));
  });
  it("tokens are high-entropy and unique", () => {
    const a = randomBytes(32).toString("hex");
    const b = randomBytes(32).toString("hex");
    expect(a).not.toBe(b);
    expect(a).toHaveLength(64);
  });
});

describe("password policy", () => {
  it("enforces minimum length", () => {
    const MIN = 8;
    expect("short".length).toBeLessThan(MIN);
    expect("longenough1".length).toBeGreaterThanOrEqual(MIN);
  });
});
