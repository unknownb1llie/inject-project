"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP);

/** Page-load entrance for the hero copy, in step with the blades converging. Children marked data-reveal animate in order. */
export function HeroReveal({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-reveal]", { autoAlpha: 0, y: 28, filter: "blur(8px)", duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.05, clearProps: "filter" });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
