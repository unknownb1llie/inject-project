/** Bento of the purchase flow, each card showing the actual screen the buyer meets. */
export function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="mx-auto max-w-[1320px] scroll-mt-28 px-3 pt-28 sm:px-4">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="como-funciona-titulo" className="text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02]">
          Da escolha ao login em menos de um minuto.
        </h2>
        <p className="mt-4 text-lg text-mute">Sem esperar vendedor responder. O sistema confere, cobra e entrega sozinho.</p>
      </div>

      <div className="mt-12 grid gap-3 md:grid-cols-6">
        <article className="card p-2 md:col-span-4">
          <div className="stage relative h-64 overflow-hidden p-6">
            <div className="card-inner absolute inset-x-6 bottom-6 bg-[#161616]/90 p-4 backdrop-blur-xl sm:left-auto sm:w-[360px]">
              <p className="text-sm text-mute">Pedido #a91f · Valorant</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-white/[0.05] px-3 py-2.5">
                  <p className="text-xs text-mute">Login</p>
                  <p className="mt-0.5 font-medium">ace_br_2091</p>
                </div>
                <div className="rounded-xl bg-white/[0.05] px-3 py-2.5">
                  <p className="text-xs text-mute">Senha</p>
                  <p className="mt-0.5 font-medium">kP7•••••q2</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <span className="flex-1 rounded-full bg-pink py-2 text-center text-sm font-medium text-white">Copiar login</span>
                <span className="flex-1 rounded-full bg-white/[0.06] py-2 text-center text-sm font-medium">Mostrar senha</span>
              </div>
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-xl font-semibold">Login no seu painel</h3>
            <p className="mt-1.5 max-w-md text-mute">Assim que o PIX cai, a conta é comprada e o acesso aparece em Meus pedidos, guardado com criptografia.</p>
          </div>
        </article>

        <article className="card p-2 md:col-span-2">
          <div className="card-inner grid h-64 place-items-center p-6">
            <div className="w-full max-w-[220px] rounded-2xl bg-white p-3 shadow-2xl">
              <div className="grid aspect-square grid-cols-7 grid-rows-7 gap-[3px]" aria-hidden>
                {Array.from({ length: 49 }, (_, i) => (
                  <span key={i} className={`rounded-[2px] ${[0, 1, 2, 4, 6, 7, 9, 13, 14, 16, 17, 20, 22, 24, 25, 28, 30, 33, 34, 36, 38, 40, 42, 43, 44, 46, 48].includes(i) ? "bg-[#131313]" : "bg-transparent"}`} />
                ))}
              </div>
              <p className="mt-2 text-center text-xs font-semibold text-[#131313]">R$ 65,90 · expira em 14:59</p>
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-xl font-semibold">PIX de 15 minutos</h3>
            <p className="mt-1.5 text-mute">QR code ou copia e cola. A conta fica reservada só pra você.</p>
          </div>
        </article>

        <article className="card p-2 md:col-span-2">
          <div className="card-inner h-56 space-y-2 p-5">
            {["Conta ainda à venda", "Preço igual ao anunciado", "Origem verificada"].map((t) => (
              <div key={t} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-3 text-sm">
                {t}
                <span className="grid size-6 place-items-center rounded-full bg-ok/15 text-ok">
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M2.5 7.5 5.5 10.5 11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            ))}
          </div>
          <div className="p-4">
            <h3 className="text-xl font-semibold">Conferida antes de cobrar</h3>
            <p className="mt-1.5 text-mute">Checamos disponibilidade e preço no momento da compra.</p>
          </div>
        </article>

        <article className="card p-2 md:col-span-2">
          <div className="card-inner grid h-56 place-items-center p-5">
            <div className="w-full max-w-[240px] space-y-2">
              <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-3 text-sm">
                <span>Conta vendida antes</span>
                <span className="text-xs text-mute">12:04</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-pink/12 px-3.5 py-3 text-sm text-pink-soft">
                <span>PIX devolvido</span>
                <span className="text-xs">12:04</span>
              </div>
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-xl font-semibold">Reembolso automático</h3>
            <p className="mt-1.5 text-mute">Se a conta sair do mercado no caminho, o dinheiro volta sozinho.</p>
          </div>
        </article>

        <article className="card p-2 md:col-span-2">
          <div className="card-inner flex h-56 flex-col justify-center gap-1 p-6">
            <p className="text-6xl font-semibold tracking-[-0.06em] text-pink-soft">5 min</p>
            <p className="text-mute">entre cada atualização do estoque</p>
          </div>
          <div className="p-4">
            <h3 className="text-xl font-semibold">Estoque sempre vivo</h3>
            <p className="mt-1.5 text-mute">Contas novas entram e as vendidas saem sem você precisar atualizar.</p>
          </div>
        </article>
      </div>
    </section>
  );
}
