import Link from "next/link";
import type { Guest as Values } from "@/lib/guest";

type Props = { values?: Values; field?: "name" | "email"; error?: string | null; next: string };

const input =
  "mt-1.5 w-full rounded-2xl bg-black/30 px-4 py-3 text-[15px] text-bone shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] outline-none transition-shadow placeholder:text-mute/70 focus:shadow-[inset_0_0_0_1.5px_var(--color-pink)] aria-[invalid=true]:shadow-[inset_0_0_0_1.5px_var(--color-warn)]";

/** Name and email for buying without an account. The values only reach our order record. */
export function GuestFields({ values, field, error, next }: Props) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 flex w-full items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">Seus dados</span>
        <Link href={`/entrar?next=${encodeURIComponent(next)}`} className="text-mute underline-offset-4 hover:text-bone hover:underline">
          Já tenho conta
        </Link>
      </legend>
      <label className="block text-sm text-mute">
        Nome completo
        <input
          name="name"
          autoComplete="name"
          required
          defaultValue={values?.name}
          aria-invalid={field === "name"}
          aria-describedby={field === "name" ? "guest-error" : undefined}
          className={input}
        />
      </label>
      <label className="block text-sm text-mute">
        Email
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={values?.email}
          aria-invalid={field === "email"}
          aria-describedby={field === "email" ? "guest-error" : "guest-hint"}
          className={input}
        />
      </label>
      {field && error ? (
        <p id="guest-error" role="alert" className="text-sm text-warn">
          {error}
        </p>
      ) : (
        <p id="guest-hint" className="text-xs leading-relaxed text-mute">
          Usamos o email só para falar sobre este pedido.
        </p>
      )}
    </fieldset>
  );
}
