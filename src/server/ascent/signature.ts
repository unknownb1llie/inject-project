import { createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCE_SECONDS = 300;
const HEADER = /^t=(\d+),v1=([0-9a-f]{64})$/;

const sign = (rawBody: string, secret: string, t: number) => createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");

/** Verifies `Ascent-Signature: t=<unix>,v1=<hex hmac-sha256(secret, t + "." + rawBody)>`. */
export function verifyAscentSignature(rawBody: string, header: string | null, secret: string, nowSeconds: number): boolean {
  const match = header ? HEADER.exec(header) : null;
  if (!match) return false;
  const t = Number(match[1]);
  if (Math.abs(nowSeconds - t) > TOLERANCE_SECONDS) return false;
  return timingSafeEqual(Buffer.from(sign(rawBody, secret, t), "hex"), Buffer.from(match[2], "hex"));
}

/** Builds a valid header; used to sign fake webhooks in tests and local e2e. */
export function signAscentPayload(rawBody: string, secret: string, nowSeconds: number): string {
  return `t=${nowSeconds},v1=${sign(rawBody, secret, nowSeconds)}`;
}
