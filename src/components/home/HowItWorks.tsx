import type { ReactNode } from "react";

function Check() {
  return (
    <span className="grid size-5 place-items-center rounded-full bg-ok/15 text-ok">
      <svg width="10" height="10" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d="M2.5 7.5 5.5 10.5 11.5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const QR_CELLS = [0, 1, 2, 4, 6, 7, 9, 13, 14, 16, 17, 20, 22, 24, 25, 28, 30, 33, 34, 36, 38, 40, 42, 43, 44, 46, 48];

type Step = { time: string; title: string; body: string; visual: ReactNode; done?: boolean };

const steps: Step[] = [
  {
    time: "0:00",
    title: "Você escolhe a conta",
    body: "Filtre por rank, skins e região. O preço que aparece é o preço final.",
    visual: (
      <div className="w-full rounded-xl bg-white/[0.04] px-3.5 py-3 text-sm">
        <p className="truncate font-medium">KR | 8 Knives | Vandal Forgotten</p>
        <p className="mt-1 flex justify-between text-mute">
          <span>Valorant</span>
          <span className="font-medium text-bone tabular-nums">R$ 89,90</span>
        </p>
      </div>
    ),
  },
  {
    time: "0:05",
    title: "Paga no PIX",
    body: "QR code ou copia e cola, válido por 15 minutos. A conta fica reservada só pra você.",
    visual: (
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5 pr-4">
        <div className="grid size-14 shrink-0 grid-cols-7 grid-rows-7 gap-px rounded-lg bg-white p-1.5" aria-hidden>
          {Array.from({ length: 49 }, (_, i) => (
            <span key={i} className={QR_CELLS.includes(i) ? "bg-[#131313]" : ""} />
          ))}
        </div>
        <div className="text-sm">
          <p className="font-medium tabular-nums">R$ 89,90</p>
          <p className="text-mute tabular-nums">expira em 14:55</p>
        </div>
      </div>
    ),
  },
  {
    time: "0:30",
    title: "Conferimos e compramos",
    body: "Quando o PIX cai, checamos se a conta ainda está à venda pelo mesmo preço e compramos na hora.",
    visual: (
      <ul className="w-full space-y-1.5 text-sm">
        {["Pagamento confirmado", "Conta ainda à venda", "Compra concluída"].map((t) => (
          <li key={t} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-2">
            {t}
            <Check />
          </li>
        ))}
      </ul>
    ),
  },
  {
    time: "0:45",
    title: "Login no seu painel",
    body: "Login e senha aparecem em Meus pedidos, guardados com criptografia. É só copiar e jogar.",
    done: true,
    visual: (
      <div className="stage w-full p-2.5">
        <div className="grid grid-cols-2 gap-1.5 text-sm">
          <div className="rounded-lg bg-black/40 px-2.5 py-2">
            <p className="text-xs text-white/60">Login</p>
            <p className="font-medium">ace_br_2091</p>
          </div>
          <div className="rounded-lg bg-black/40 px-2.5 py-2">
            <p className="text-xs text-white/60">Senha</p>
            <p className="font-medium">kP7•••q2</p>
          </div>
        </div>
      </div>
    ),
  },
];

const guarantees = [
  { title: "Reembolso automático", body: "Se a conta for vendida para outra pessoa no caminho, o PIX volta sozinho para você." },
  { title: "Estoque atualizado a cada 5 minutos", body: "Contas vendidas saem do site e novas entram sem você precisar recarregar." },
];

/** One order, start to finish, told as a timeline so the "under a minute" claim is something you can read. */
export function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="mx-auto max-w-[1320px] scroll-mt-28 px-3 pt-28 sm:px-4">
      <div className="card grid gap-10 p-5 sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:p-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="como-funciona-titulo" className="max-w-[14ch] text-[clamp(2.2rem,4.4vw,3.6rem)] font-semibold leading-[1]">
            Da escolha ao login em menos de um minuto.
          </h2>
          <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-mute">
            Sem esperar vendedor responder. O sistema confere, cobra e entrega sozinho, a qualquer hora.
          </p>
          <dl className="mt-10 max-w-md divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {guarantees.map((g) => (
              <div key={g.title} className="py-4">
                <dt className="font-medium">{g.title}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-mute">{g.body}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <ol className="relative">
            {steps.map((step, i) => (
              <li key={step.title} className="relative grid grid-cols-[2.25rem_1fr] gap-x-3 pb-9 last:pb-0 sm:grid-cols-[4rem_1fr] sm:gap-x-4">
                <time className="pt-0.5 text-right text-[15px] font-medium tabular-nums text-mute">{step.time}</time>
                <div className="relative pl-7 sm:pl-8">
                  {i < steps.length - 1 && <span aria-hidden className="absolute left-[7px] top-6 -bottom-9 w-px bg-white/[0.09]" />}
                  <span
                    aria-hidden
                    className={`absolute left-0 top-1.5 size-[15px] rounded-full ${step.done ? "bg-pink shadow-[0_0_0_5px_rgb(255_10_140/0.18)]" : "bg-card shadow-[inset_0_0_0_2px_rgb(255_255_255/0.22)]"}`}
                  />
                  <div className="flex flex-col gap-4">
                    <div className="max-w-[42ch]">
                      <h3 className="text-xl font-semibold tracking-[-0.025em]">{step.title}</h3>
                      <p className="mt-1.5 leading-relaxed text-mute">{step.body}</p>
                    </div>
                    <div className="w-full max-w-[19rem]">{step.visual}</div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 pl-[calc(2.25rem+0.75rem)] text-sm text-mute sm:pl-[calc(4rem+1rem)]">
            Tempos de um pedido típico. A confirmação do PIX depende do seu banco.
          </p>
        </div>
      </div>
    </section>
  );
}
