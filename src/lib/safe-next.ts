/** Post-login redirect target: same-site relative paths only, to avoid open redirects. */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/painel";
  return value;
}
