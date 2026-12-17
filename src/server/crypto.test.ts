import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decrypt, encrypt } from "./crypto";

const key = randomBytes(32);

describe("credential crypto", () => {
  it("round-trips a UTF-8 payload", () => {
    const plain = JSON.stringify({ login: "conta_ção", password: "p@ss" });
    expect(decrypt(encrypt(plain, key), key)).toBe(plain);
  });

  it("uses a fresh IV each time", () => {
    expect(encrypt("same", key).iv).not.toBe(encrypt("same", key).iv);
  });

  it("does not leak the plaintext", () => {
    expect(encrypt("hunter2", key).ciphertext).not.toContain("hunter2");
  });

  it("throws when the auth tag was tampered with", () => {
    const sealed = encrypt("secret", key);
    const tag = Buffer.from(sealed.tag, "base64");
    tag[0] ^= 1;
    expect(() => decrypt({ ...sealed, tag: tag.toString("base64") }, key)).toThrow();
  });

  it("throws with the wrong key", () => {
    expect(() => decrypt(encrypt("secret", key), randomBytes(32))).toThrow();
  });
});
