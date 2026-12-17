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
            <Image src="/brand/butterfly.png" alt="" width={64} height={48} className="h-[0.48em] w-auto brightness-0 invert" />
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
        <div className="stage relative h-[460px] overflow-hidden sm:h-[560px]">
          <HeroScene />
          <Image
            src="/brand/agent.webp"
            alt="Agente da Inject"
            width={800}
            height={930}
            priority
            className="pointer-events-none absolute -right-6 bottom-0 h-[92%] w-auto object-contain [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_35%),linear-gradient(to_top,transparent,black_18%)]"
          />
          <div className="absolute bottom-5 left-5 w-[260px] space-y-2.5 sm:bottom-8 sm:left-8 sm:w-[290px]">
            <div className="card-inner flex items-center gap-3 bg-[#161616]/90 p-3.5 backdrop-blur-xl">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ok/15 text-ok">
                <CheckIcon />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">PIX aprovado</p>
                <p className="truncate text-xs text-mute">Conta Valorant · Ascendant 2</p>
              </div>
              <span className="text-sm font-semibold tabular-nums">R$ 168,90</span>
            </div>
            <div className="card-inner bg-[#161616]/90 p-3.5 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Login entregue</p>
                <span className="rounded-full bg-pink/15 px-2 py-0.5 text-[11px] font-medium text-pink-soft">agora</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                  <p className="text-mute">Login</p>
                  <p className="mt-0.5 font-medium">ace_br•••</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                  <p className="text-mute">Senha</p>
                  <p className="mt-0.5 font-medium">••••••••</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
