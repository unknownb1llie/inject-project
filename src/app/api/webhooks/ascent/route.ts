import { after } from "next/server";
import { serverEnv } from "@/lib/env";
import { parseAscentEvent } from "@/server/ascent/client";
import { verifyAscentSignature } from "@/server/ascent/signature";
import { orderDeps } from "@/server/deps";
import { runEventFollowUp } from "@/server/orders/after-event";
import { handleAscentEvent } from "@/server/orders/webhook";

export const maxDuration = 300;

export async function POST(request: Request): Promise<Response> {
  const env = serverEnv();
  const rawBody = await request.text();
  if (!verifyAscentSignature(rawBody, request.headers.get("ascent-signature"), env.ascent.webhookSecret, Math.floor(Date.now() / 1000))) {
    console.warn("[webhook] rejected: bad signature");
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event;
  try {
    event = parseAscentEvent(rawBody);
  } catch (error) {
    console.warn("[webhook] rejected: unparseable payload", { error });
    return Response.json({ error: "invalid_payload" }, { status: 400 });
  }

  const deps = orderDeps();
  try {
    const outcome = await handleAscentEvent(deps, event);
    // Ascent waits at most 8 s: answer now, buy on LZT after the response.
    after(() => runEventFollowUp(deps, outcome));
    return Response.json({ received: true, action: outcome.action });
  } catch (error) {
    console.error("[webhook] processing failed", { eventId: event.id, type: event.type, error });
    return Response.json({ error: "processing_failed" }, { status: 500 });
  }
}
