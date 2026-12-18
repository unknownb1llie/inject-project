# Inject

Loja de contas de Valorant, Steam e Fortnite. O catálogo vem do LZT Market, o pagamento é PIX pela Ascent e a entrega é automática: quando o PIX cai, a conta é comprada no LZT e o login aparece criptografado no painel do cliente.

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4, PostgreSQL + Drizzle, Better Auth, Three.js + GSAP, Vitest, Playwright.

## Rodando local

```bash
npm install
cp .env.example .env.local   # preencha os valores
npm run db:start             # Postgres do projeto em .pgdata, porta 5433
npm run db:migrate
npm run sync                 # puxa o catálogo (LZT real ou fixtures)
npm run dev
```

Com `ASCENT_FAKE=true` nenhum PIX real é criado e nenhuma conta é comprada de verdade: o checkout mostra um botão "Simular pagamento" que percorre o mesmo caminho do webhook real, e a compra no LZT roda em modo de simulação.

## Verificação

```bash
npm run typecheck
npm run lint
npm test             # unit + integração, banco de teste real (TEST_DATABASE_URL)
npm run test:e2e     # build de produção na porta 3100, desktop e mobile
```

Os testes e o e2e usam `TEST_DATABASE_URL`, que é limpo a cada execução. Não rode os dois ao mesmo tempo.

## Como o dinheiro anda

1. `createOrder` confere a conta no LZT (ainda à venda, mesmo preço), reserva o anúncio e cria a cobrança na Ascent com `Idempotency-Key`. Valores sempre em centavos e calculados no servidor.
2. `POST /api/webhooks/ascent` verifica a assinatura HMAC (`Ascent-Signature`, tolerância de 5 min), grava o id do evento (reenvio não paga duas vezes) e responde na hora; a compra no LZT roda depois da resposta.
3. Se a conta sumir ou mudar de preço no caminho, o PIX é devolvido automaticamente. Falhas inesperadas ficam como `needs_attention`.
4. `POST /api/cron/sync` (Bearer `CRON_SECRET`) sincroniza o catálogo e varre pedidos travados.

## Meta Pixel

O pixel só carrega na produção da Vercel (`VERCEL_ENV=production`). `Purchase` sai do navegador e, pela Conversions API, do servidor, com o mesmo `event_id` (id do pedido), e a Meta descarta a repetição. O envio do servidor precisa de `META_CAPI_ACCESS_TOKEN` e de pagamentos reais (`asc_live_`); o que falhar é reenviado pelo cron por até 24 h.

Para validar, preencha `META_CAPI_TEST_EVENT_CODE` com o código da aba Test events, refaça o deploy, teste e depois apague a variável.

## Deploy na Vercel

O banco é o Supabase (projeto `inject`, região ca-central-1). As funções rodam em `yul1` (Montreal), ao lado do banco.

1. Vercel → **Add New → Project** → importe `unknownb1llie/inject-project` (Next.js é detectado sozinho).
2. **Environment Variables**: cole o conteúdo do `.env.vercel.local` (fica só na sua máquina) e troque `SENHA_DO_BANCO` pela senha do banco do Supabase.
3. Deploy. Em produção, o build aplica as migrações pendentes antes do `next build` (`vercel.json`).
4. **Domains**: adicione `injectproject.com` e aponte o DNS como a Vercel indicar.
5. Na Ascent, o webhook é `https://injectproject.com/api/webhooks/ascent` com os eventos `charge.paid`, `charge.expired`, `charge.canceled`, `refund.completed` e `refund.failed`.

O agendamento `sync-and-sweep` (`vercel.json`) chama `POST /api/cron/sync` a cada 15 minutos com `Authorization: Bearer $CRON_SECRET`, que a Vercel envia sozinha. O build não acessa o banco além das migrações.
