import Image from "next/image";
import Link from "next/link";
import { GAME_NAME, GAMES } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="mt-32 overflow-hidden px-3 pb-3 sm:px-4">
      <div className="card mx-auto max-w-[1320px] p-8 sm:p-10">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-xs">
            <div className="flex items-center gap-2">
              <Image src="/brand/butterfly.png" alt="" width={28} height={21} />
              <span className="text-lg font-semibold tracking-[-0.03em]">Inject</span>
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-mute">Contas conferidas antes de cada venda, pagamento no PIX e entrega automática no seu painel.</p>
          </div>
          <nav aria-label="Jogos no rodapé" className="flex flex-col gap-2.5 text-[15px]">
            <span className="text-mute">Contas</span>
            {GAMES.map((g) => (
              <Link key={g} href={`/${g}`} className="w-fit hover:text-pink-soft">
                {GAME_NAME[g]}
              </Link>
            ))}
          </nav>
          <nav aria-label="Sua conta" className="flex flex-col gap-2.5 text-[15px]">
            <span className="text-mute">Sua conta</span>
            <Link href="/painel" className="w-fit hover:text-pink-soft">Meus pedidos</Link>
            <Link href="/entrar" className="w-fit hover:text-pink-soft">Entrar</Link>
            <Link href="/criar-conta" className="w-fit hover:text-pink-soft">Criar conta</Link>
          </nav>
        </div>
        <p className="mt-12 border-t border-white/[0.06] pt-6 text-sm text-mute">
          © {2026} Inject. Não somos afiliados à Riot Games, Valve ou Epic Games.
        </p>
      </div>
      <p aria-hidden className="mx-auto mt-2 max-w-[1320px] select-none text-center text-[clamp(5rem,24vw,22rem)] font-semibold leading-[0.78] tracking-[-0.07em] text-white/[0.06]">
        INJECT
      </p>
    </footer>
  );
}
