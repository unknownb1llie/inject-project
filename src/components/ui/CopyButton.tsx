"use client";

import { useState } from "react";
import { buttonClass, type ButtonVariant } from "./button";

export function CopyButton({ value, label = "Copiar", variant = "secondary", className = "" }: { value: string; label?: string; variant?: ButtonVariant; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("done");
    } catch (error) {
      console.error("[copy] clipboard unavailable", { error });
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button type="button" onClick={copy} className={buttonClass(variant, "md", className)} aria-live="polite">
      {state === "done" ? "Copiado" : state === "failed" ? "Copie manualmente" : label}
    </button>
  );
}
