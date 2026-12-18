"use client";

import { useEffect, useEffectEvent } from "react";
import { trackViewContent, type TrackedProduct } from "@/lib/meta-pixel";

export function TrackViewContent({ contentId, priceCents }: TrackedProduct) {
  // A price refresh on the same page is not a new view.
  const track = useEffectEvent((id: string) => trackViewContent({ contentId: id, priceCents }));
  useEffect(() => track(contentId), [contentId]);
  return null;
}
