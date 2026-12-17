import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps same-site relative paths", () => {
    expect(safeNext("/painel")).toBe("/painel");
    expect(safeNext("/conta/123?x=1")).toBe("/conta/123?x=1");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null, undefined])("falls back to /painel for %s", (value) => {
    expect(safeNext(value)).toBe("/painel");
  });
});
