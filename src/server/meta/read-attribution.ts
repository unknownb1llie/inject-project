import "server-only";
import { cookies, headers } from "next/headers";
import { parseAttribution, type Attribution } from "./attribution";

export async function readAttribution(): Promise<Attribution> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return parseAttribution({ fbp: jar.get("_fbp")?.value, fbc: jar.get("_fbc")?.value, forwardedFor: head.get("x-forwarded-for"), userAgent: head.get("user-agent") });
}
