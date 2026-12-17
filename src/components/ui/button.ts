export type ButtonVariant = "primary" | "light" | "secondary" | "quiet";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2.5 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 ease-snap active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-pink text-white glow-pink hover:bg-pink-soft",
  light: "bg-white text-pink hover:bg-white/90",
  secondary: "bg-white/[0.04] text-bone shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] hover:bg-white/[0.08]",
  quiet: "text-mute hover:text-bone",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-14 pl-6 pr-2 text-base",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = ""): string {
  return [base, variants[variant], variant === "quiet" ? "" : sizes[size], extra].filter(Boolean).join(" ");
}
