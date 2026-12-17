# Inject Project — loja de contas (Valorant, Steam, Fortnite)

Data: 2026-12-17 · Status: aguardando aprovação

## Intenção
Loja própria da marca **Inject** (domínio `.com`) que revende contas da LZT Market com margem, cobra via PIX pela gateway **Ascent** (onlyascent.com) e entrega o login automaticamente no dashboard do cliente. O visual é parte do produto: precisa parecer marca, não template.

## Objetivos
- Catálogo de Valorant, Steam e Fortnite com filtros úteis por jogo (rank/skins, jogos/nível, skins/V-Bucks).
- Conta de usuário (cadastro, login, sair).
- Checkout PIX (QR + copia-e-cola + contagem regressiva + status ao vivo).
- Entrega automática: pagou → compra na LZT → login/senha no dashboard.
- Dashboard: pedidos, status, credenciais com revelar/copiar.

## Não-objetivos (v1)
- Painel admin (margem e chaves por env).
- Recuperar senha por e-mail (exige provedor de e-mail; entra na v1.1).
- Cartão, cupons, afiliados, multi-idioma (só pt-BR).
- Venda de cheats (as artes de cheat da pasta não entram; só a marca).

## Anti-objetivos (falha mesmo que "funcione")
- Listar conta de origem roubada. **Filtro fixo**: só `origin` ∈ `personal, autoreg, self_registration, resale`. Nunca `brute, phishing, stealer, dummy, retrieve_via_support`.
- Cobrar duas vezes ou comprar duas vezes na LZT por reenvio de webhook.
- Cliente pagar e ficar sem conta e sem dinheiro.
- Visual genérico: gradiente roxo, grade de cards idênticos, Inter, emoji, sombra pesada, hero centralizado clichê.

## Restrições descobertas
- **Ascent**: `amount_cents` máx. 100000 (R$ 1.000) → listings acima disso não entram. Webhook assinado `Ascent-Signature: t=..,v1=..` (HMAC-SHA256 de `t.rawBody`, tolerância 300 s). `Idempotency-Key` no POST. Reembolso exige chave "Cobra e movimenta". Sandbox com `asc_test_` + `POST /charges/{id}/simulate`.
- **LZT**: `https://api.lzt.market`, Bearer. Busca por categoria ~20 req/min → catálogo precisa ser sincronizado, não consultado ao vivo. `currency=brl` suportado. `POST /{id}/fast-buy` devolve `item.loginData` (login/senha) e `item.emailLoginData`; erro `retry_request` = repetir; `This item is sold.` = vendido.

## Abordagens consideradas
1. **Revenda automática + catálogo sincronizado** — escolhida pelo usuário. Rápido, sem limite de taxa no tráfego público, sem capital parado.
2. Revenda com catálogo ao vivo — quebra no limite de 20 req/min.
3. Estoque próprio — entrega garantida, mas exige capital e cadastro manual.

## Stack (decisão minha)
Next.js (App Router, versão atual, `output: standalone`) + TypeScript strict · **PostgreSQL próprio** (dev: Postgres 16 já instalado nesta máquina; produção: Postgres do Railway) via **Drizzle ORM** (schema tipado + migrations versionadas) · **Better Auth** (e-mail/senha, sessões no próprio Postgres, cookie httpOnly; evita escrever auth do zero) · Tailwind v4 · Three.js (só no hero, import dinâmico, client) · GSAP + ScrollTrigger · Zod nas bordas · Vitest (unidade, Postgres de teste real) + Playwright (e2e).

**Hospedagem: Railway** (escolha minha). Next roda como servidor Node contínuo, então a compra pós-webhook não depende de função serverless com timeout, e o Postgres fica no mesmo projeto/rede privada. Vercel exigiria banco externo (Neon) e Cron só no plano Pro; continua possível trocando só a `DATABASE_URL`.

**Autorização** (substitui RLS): toda leitura/escrita passa por funções de servidor que recebem o `userId` da sessão e filtram por ele; nenhuma query vem do navegador. O app conecta com um usuário Postgres sem superusuário.

## Fluxo de dinheiro
1. **Sync** (`/api/cron/sync`, protegido por `CRON_SECRET`; serviço Cron do Railway chamando a rota a cada 5 min; em dev, `npm run sync`): para cada jogo, busca páginas em BRL com filtro de origem, upsert em `listings`, marca como indisponível o que sumiu.
2. **Preço**: `cost_cents = round(lzt_price * 100)`; `price_cents = ceil(cost_cents * (1 + MARGIN_<GAME>))` arredondado para cima terminando em 90 centavos. Margem padrão 30% por jogo, configurável por env. Descarta se `price_cents > 100000`.
3. **Criar pedido** (server action, usuário logado): relê `GET /{item_id}` na LZT; se vendido/preço subiu → atualiza listing e avisa. Insere `orders` (`pending_payment`) — índice único parcial em `listing_id` para status ativos impede dois pedidos na mesma conta. Cria cobrança Ascent (`external_id = order.id`, `Idempotency-Key = order.id`, `expires_in = 900`). Redireciona para `/checkout/[id]`.
4. **Webhook** (`/api/webhooks/ascent`): lê corpo cru, valida assinatura + janela, insere `event_id` em `webhook_events` (PK → dedupe; duplicado responde 200). `charge.paid` → transição condicional `pending_payment → paid → purchasing` (UPDATE ... WHERE status = X; só quem ganha a transição compra). `charge.expired/canceled` → libera o listing.
   A Ascent espera no máx. 8 s pela resposta e a LZT pode demorar mais → o webhook só registra e responde 200; a compra roda depois da resposta (`after()` do Next.js) e o cron de sync também varre pedidos `paid` parados há mais de 2 min (rede de segurança).
5. **Compra LZT**: `fast-buy` com o preço registrado; repete em `retry_request` (até 10 com backoff). Sucesso → credenciais cifradas AES-256-GCM (`CREDENTIALS_KEY`) em `order_credentials`, status `delivered`. Vendido, preço mudou, saldo LZT insuficiente ou outro erro definitivo → `refunding` → reembolso Ascent (`Idempotency-Key = refund-<order>`) → `refunded`. Falha inesperada → `needs_attention` + log com contexto.
6. Servidor é a fonte da verdade de preço e status; o cliente só exibe.

## Dados (PostgreSQL + Drizzle)
- `listings` (item_id PK, game, title, cost_cents, price_cents, attrs jsonb, origin, available, synced_at) — leitura pública só `available`.
- `orders` (id uuid, user_id, listing_id, game, price_cents, cost_cents, status, ascent_charge_id, pix_copy_paste, pix_qr, expires_at, timestamps) — leitura só do dono (filtro por `user_id` da sessão); escrita só pelo servidor.
- `order_credentials` (order_id PK, ciphertext, iv, tag) — nunca sai do servidor cifrado; decifrado só após checar o dono.
- `webhook_events` (event_id PK, type, received_at).
- Tabelas do Better Auth (`user`, `session`, `account`, `verification`).

## Interface
Direção: **"armory ledger"** — fundo `#131313`, superfícies `#1a1a1a`, linhas `#262626`, rosa da marca `#FF0A8C` usado com parcimônia (ações, rank, foco), branco `#EDEDED`. Toda forma com **chanfro de 45°** (clip-path), como os blocos do logo. Tipografia: display stencil pesada (Saira Stencil One), UI angular (Chakra Petch), números em mono (JetBrains Mono).
- **Home**: hero assimétrico à esquerda com wordmark; à direita cena Three.js de lâminas chanfradas rosa/grafite em órbita lenta reagindo ao mouse, partículas em forma de borboleta. GSAP: entrada em cortes diagonais, contadores, três "portais" de jogo grandes e desiguais (não cards iguais).
- **Catálogo** (`/valorant`, `/steam`, `/fortnite`): lista densa estilo planilha/terminal — linha por conta com stats em colunas mono, badge de rank chanfrado, preço à direita; filtros em barra lateral via search params (SSR). Paginação por cursor.
- **Detalhe** `/conta/[id]`: stats grandes, inventário/skins, garantia, CTA comprar.
- **Checkout** `/checkout/[id]`: QR em moldura chanfrada, copia-e-cola, timer 15 min, status por polling a cada 4 s → transição animada para "entregue".
- **Auth** `/entrar`, `/criar-conta`: tela dividida com o banner recortado em diagonal.
- **Dashboard** `/painel`: pedidos em linha do tempo, credencial mascarada com revelar/copiar.
- Estados completos (carregando, vazio, erro, sucesso), foco visível, teclado, contraste AA, `prefers-reduced-motion` desliga Three/GSAP pesado.

## Testes
- Unidade (Vitest, TDD): cálculo de preço/margem/limite, filtro de origem, mapeamento LZT → listing por jogo, verificação de assinatura Ascent (válida, adulterada, expirada), máquina de estados do pedido, cifra/decifra de credenciais, fluxo do webhook com LZT/Ascent falsos (pago, duplicado, vendido → reembolso, retry_request).
- E2E (Playwright, desktop + mobile): navegar catálogo, cadastro/login, criar pedido, checkout em sandbox, simular pago, ver credencial no painel.
- Verificação: `tsc`, lint, build, migrations aplicadas num banco limpo.

## Fica para quem constrói
Escolha exata de filtros por jogo dentro da lista acima; detalhes da cena 3D; copy dos textos.

## Precisa do usuário para rodar de verdade
Token LZT (escopo market), `balance_id` e saldo da LZT em BRL (o `fast-buy` envia o preço na moeda da conta; se o saldo for em outra moeda, converto pelo `price_currency` do item), chave Ascent (`asc_test_` para dev, "Cobra e movimenta"), segredo do webhook, `DATABASE_URL` (local e Railway), nome exato do domínio. Até lá: fixtures locais da LZT e sandbox Ascent.
