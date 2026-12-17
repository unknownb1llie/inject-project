import Image from "next/image";
import Link from "next/link";
import { GAME_NAME, GAMES } from "@/lib/format";

const linkClass = "w-fit text-[15px] text-bone/85 transition-colors hover:text-pink-soft";
const SUPPORT_WHATSAPP = "https://wa.me/5511986063429";
const SUPPORT_PHONE = "tel:+5511986063429";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-24 max-w-[1320px] px-3 pb-4 sm:px-4">
      <div className="card p-2">
        <div className="card-inner grid gap-10 p-6 sm:p-8 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link href="/" className="flex w-fit items-center gap-2.5" aria-label="Inject, página inicial">
              <Image src="/brand/mark.png" alt="" width={30} height={23} />
              <span className="text-xl font-semibold tracking-[-0.03em]">Inject</span>
            </Link>
            <p className="mt-4 leading-relaxed text-mute">Contas de Valorant, Steam e Fortnite conferidas antes de cada venda. Pague no PIX e receba o login no seu painel.</p>
          </div>
          <nav aria-label="Jogos no rodapé" className="flex flex-col gap-3">
            <p className="text-sm text-mute">Contas</p>
            {GAMES.map((g) => (
              <Link key={g} href={`/${g}`} className={linkClass}>
                {GAME_NAME[g]}
              </Link>
            ))}
            <Link href="/valorant/gift-card" className={linkClass}>
              Valorant Points
            </Link>
          </nav>
          <nav aria-label="Sua conta" className="flex flex-col gap-3">
            <p className="text-sm text-mute">Sua conta</p>
            <Link href="/painel" className={linkClass}>
              Meus pedidos
            </Link>
            <Link href="/entrar" className={linkClass}>
              Entrar
            </Link>
            <Link href="/criar-conta" className={linkClass}>
              Criar conta
            </Link>
          </nav>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-mute">Suporte</p>
            <a href={SUPPORT_WHATSAPP} target="_blank" rel="noopener noreferrer" className={linkClass}>
              WhatsApp (11) 98606-3429
            </a>
            <a href={SUPPORT_PHONE} className={linkClass}>
              Ligar para o suporte
            </a>
          </div>
        </div>
        <div className="flex flex-col gap-2 px-6 py-4 text-sm text-mute sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 INJECT PRO LTDA · CNPJ 62.823.544/0001-00</p>
          <p>Não somos afiliados à Riot Games, Valve ou Epic Games.</p>
        </div>
      </div>
    </footer>
  );
}
