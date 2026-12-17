import Image from "next/image";
import Link from "next/link";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import { HeroReveal } from "./HeroReveal";
import { HeroScene } from "./HeroScene";

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M2.5 7.5 5.5 10.5 11.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="mx-auto grid max-w-[1320px] items-center gap-6 px-3 sm:px-4 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
      <HeroReveal className="px-2 py-10 lg:py-0">
        <h1 data-reveal className="text-[clamp(2.9rem,6.4vw,5.6rem)] font-semibold leading-[0.95]">
          Contas prontas{" "}
          <span className="inline-grid h-[0.78em] w-[1.15em] translate-y-[0.06em] place-items-center rounded-[0.22em] bg-pink align-baseline glow-pink">
            <Image src="/brand/mark.png" alt="" width={64} height={48} className="h-[0.48em] w-auto brightness-0 invert" />
          </span>{" "}
          pra jogar agora.
        </h1>
        <p data-reveal className="mt-6 max-w-[44ch] text-lg leading-relaxed text-mute">
          Valorant, Steam e Fortnite com entrega automática. Você paga no PIX e o login aparece no seu painel em segundos.
        </p>
        <div data-reveal className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/valorant" className={buttonClass("primary", "lg", "group")}>
            Ver contas
            <ArrowChip />
          </Link>
          <Link href="#como-funciona" className={buttonClass("secondary", "lg", "pr-6")}>
            Como funciona
          </Link>
        </div>
        <ul data-reveal className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
          {["Conta conferida antes de cobrar", "Login na hora", "PIX de volta se a conta sumir"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="text-pink-soft">
                <CheckIcon />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </HeroReveal>

      <div className="card relative p-2">
        <div className="relative h-[480px] overflow-hidden rounded-[var(--radius-inner)] bg-pink-deep sm:h-[580px]">
          <Image
            src="/brand/art.webp"
            alt="Agente da Inject"
            fill
            priority
            sizes="(min-width: 1024px) 640px, 95vw"
            className="object-cover object-[62%_18%]"
          />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(19_19_19/0)_35%,rgb(19_19_19/0.92)_100%),linear-gradient(90deg,rgb(19_19_19/0.55),transparent_45%)]" />
          <HeroScene />

          <div className="absolute inset-x-4 bottom-4 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[340px]">
            <div className="rounded-[22px] bg-[#141414]/75 p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09),0_24px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-mute">Pedido entregue</p>
                  <p className="truncate text-[15px] font-medium">Valorant · Ascendant 2</p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-[15px] font-semibold tabular-nums">R$ 168,90</span>
              </div>
              <ol className="mt-4 grid grid-cols-3 gap-1.5 text-[11px]">
                {["PIX aprovado", "Conta comprada", "Login entregue"].map((step, i) => (
                  <li key={step} className="space-y-1.5">
                    <span className={`block h-1 rounded-full ${i === 2 ? "bg-pink" : "bg-pink/45"}`} />
                    <span className={i === 2 ? "text-bone" : "text-mute"}>{step}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex items-center gap-2 rounded-2xl bg-black/35 py-1.5 pl-3.5 pr-1.5">
                <div className="min-w-0 flex-1 text-sm">
                  <span className="text-mute">Login </span>
                  <span className="font-mono">ace_br•••••</span>
                </div>
                <span className="rounded-full bg-pink px-3.5 py-1.5 text-xs font-medium text-white">Copiar</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
