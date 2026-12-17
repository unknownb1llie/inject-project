import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signAscentPayload, verifyAscentSignature } from "./signature";

const secret = "whsec_test";
const body = '{"id":"evt_1","type":"charge.paid"}';
const now = 1_800_000_000;

function header(t: number, payload = body, key = secret): string {
  return `t=${t},v1=${createHmac("sha256", key).update(`${t}.${payload}`).digest("hex")}`;
}

describe("verifyAscentSignature", () => {
  it("accepts a valid signature inside the tolerance window", () => {
    expect(verifyAscentSignature(body, header(now - 10), secret, now)).toBe(true);
  });

  it("rejects a tampered body", () => {
    expect(verifyAscentSignature(body.replace("paid", "PAID"), header(now), secret, now)).toBe(false);
  });

  it("rejects a signature made with another secret", () => {
    expect(verifyAscentSignature(body, header(now, body, "other"), secret, now)).toBe(false);
  });

  it("rejects timestamps older or newer than 300 seconds", () => {
    expect(verifyAscentSignature(body, header(now - 301), secret, now)).toBe(false);
    expect(verifyAscentSignature(body, header(now + 301), secret, now)).toBe(false);
  });

  it.each([null, "", "t=abc,v1=00", "v1=" + "a".repeat(64), `t=${now},v1=${"z".repeat(64)}`, `t=${now},v1=abc`])("rejects malformed header %s", (h) => {
    expect(verifyAscentSignature(body, h, secret, now)).toBe(false);
  });

  it("produces headers it can verify (used by tests and e2e)", () => {
    expect(verifyAscentSignature(body, signAscentPayload(body, secret, now), secret, now)).toBe(true);
  });
});
