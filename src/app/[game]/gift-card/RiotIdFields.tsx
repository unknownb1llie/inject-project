import type { GiftCardState, RiotFields } from "./actions";

type Props = { riot?: RiotFields; field?: GiftCardState["field"]; error: string | null };

const box =
  "rounded-2xl bg-black/30 px-4 py-3 text-[15px] text-bone shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] outline-none transition-shadow placeholder:text-mute/60 focus:shadow-[inset_0_0_0_1.5px_var(--color-pink)] aria-[invalid=true]:shadow-[inset_0_0_0_1.5px_var(--color-warn)]";

/** The Riot ID that receives the VP, typed as it shows in game: name and tagline. */
export function RiotIdFields({ riot, field, error }: Props) {
  const riotError = field === "riotName" || field === "riotTag" ? error : null;
  return (
    <div>
      <p className="text-lg font-semibold">Para qual conta?</p>
      <p className="mb-4 mt-1 text-sm text-mute">Seu Riot ID, como aparece no jogo. Ex.: Ace#BR1</p>
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1 text-sm text-mute">
          Nome de jogo
          <input
            name="riotName"
            required
            minLength={3}
            maxLength={16}
            autoComplete="off"
            spellCheck={false}
            placeholder="Ace"
            defaultValue={riot?.name}
            aria-invalid={field === "riotName"}
            aria-describedby={riotError ? "riot-error" : undefined}
            className={`mt-1.5 w-full ${box}`}
          />
        </label>
        <span aria-hidden className="pb-3 text-xl font-semibold text-mute">
          #
        </span>
        <label className="w-28 shrink-0 text-sm text-mute">
          Tagline
          <input
            name="riotTag"
            required
            minLength={3}
            maxLength={6}
            autoComplete="off"
            spellCheck={false}
            placeholder="BR1"
            defaultValue={riot?.tag}
            aria-invalid={field === "riotTag"}
            aria-describedby={riotError ? "riot-error" : undefined}
            className={`mt-1.5 w-full ${box}`}
          />
        </label>
      </div>
      {riotError && (
        <p id="riot-error" role="alert" className="mt-2 text-sm text-warn">
          {riotError}
        </p>
      )}
    </div>
  );
}
