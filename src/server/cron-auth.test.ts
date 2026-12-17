import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "./cron-auth";

const secret = "s".repeat(64);

describe("isAuthorizedCron", () => {
  it("accepts the exact bearer secret", () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
  });

  it.each([null, "", `Bearer ${secret}x`, `Bearer ${"t".repeat(64)}`, secret, `Basic ${secret}`])("rejects %s", (header) => {
    expect(isAuthorizedCron(header, secret)).toBe(false);
  });
});
