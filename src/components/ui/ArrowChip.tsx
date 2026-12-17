export function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 8h9m0 0L8 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The square arrow chip that sits at the end of primary pill buttons. */
export function ArrowChip({ tone = "light" }: { tone?: "light" | "pink" }) {
  return (
    <span
      aria-hidden
      className={`grid size-10 place-items-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 ${tone === "light" ? "bg-white text-pink" : "bg-pink text-white"}`}
    >
      <ArrowIcon />
    </span>
  );
}
