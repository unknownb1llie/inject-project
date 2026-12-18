import { describe, expect, it } from "vitest";
import { parseAttribution } from "./attribution";

describe("parseAttribution", () => {
  it("keeps Meta cookies, the first forwarded IP and the user agent", () => {
    expect(parseAttribution({ fbp: "fb.1.1700000000000.123", fbc: "fb.1.1700000000000.AbC_d", forwardedFor: "200.1.2.3, 10.0.0.1", userAgent: "UA" })).toEqual({
      metaFbp: "fb.1.1700000000000.123",
      metaFbc: "fb.1.1700000000000.AbC_d",
      clientIp: "200.1.2.3",
      clientUserAgent: "UA",
    });
  });

  it("drops missing or malformed values", () => {
    expect(parseAttribution({ fbp: "<script>", fbc: undefined, forwardedFor: "nope", userAgent: null })).toEqual({ metaFbp: null, metaFbc: null, clientIp: null, clientUserAgent: null });
  });
});
