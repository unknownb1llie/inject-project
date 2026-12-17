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

## Deploy na Railway

1. Crie um projeto com um serviço **PostgreSQL** e um serviço a partir deste repositório. O `railway.json` já define build, migração antes de cada deploy (`npm run db:migrate`) e start.
2. No serviço do app, configure as variáveis do `.env.example`:
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `NEXT_PUBLIC_SITE_URL=https://injectproject.com` e `BETTER_AUTH_URL=https://injectproject.com` (antes do primeiro build: o valor entra no código compilado)
   - `ASCENT_FAKE=false`, `ASCENT_API_KEY` (`asc_live_…`) e `ASCENT_WEBHOOK_SECRET`
   - `LZT_USE_FIXTURES=false`, `LZT_API_TOKEN` e `LZT_BALANCE_ID`
   - `BETTER_AUTH_SECRET`, `CREDENTIALS_KEY` e `CRON_SECRET` novos (não reutilize os de dev)
3. Na Ascent, cadastre o webhook `https://injectproject.com/api/webhooks/ascent` com os eventos `charge.paid`, `charge.expired`, `charge.canceled`, `refund.completed` e `refund.failed`.
4. Crie um serviço de cron na Railway (a cada 5 minutos) que rode:
   ```bash
   curl -fsS -X POST "https://injectproject.com/api/cron/sync" -H "Authorization: Bearer $CRON_SECRET"
   ```

O build não acessa o banco, então funciona sem a rede privada da Railway.
