import { expect, test, type Page } from "@playwright/test";

async function signUp(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await page.goto("/criar-conta");
  await page.getByLabel("Nome").fill("Cliente E2E");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("senha-e2e-123");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/painel$/);
}

test("home shows the games and fresh listings", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Contas prontas");
  await expect(page.getByRole("heading", { name: "Escolha seu jogo" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
});

test("catalog filters narrow the list and keep an empty state", async ({ page }) => {
  await page.goto("/steam?games=9999");
  await expect(page.getByText("Nenhuma conta com esses filtros.")).toBeVisible();
  await page.goto("/fortnite?sort=price_asc");
  await expect(page.getByText(/contas? encontradas?/)).toBeVisible();
});

test("buying without a session asks to sign in first", async ({ page }) => {
  await page.goto("/valorant");
  await page.locator("article h3 a").first().click();
  await page.getByRole("button", { name: "Comprar com PIX" }).click();
  await expect(page).toHaveURL(/\/entrar\?next=%2Fconta%2F\d+/);
});

test("sign up, buy with PIX, get the login in the dashboard", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydrat|Minified React error #(418|423|425)/i.test(msg.text())) hydrationErrors.push(msg.text());
  });
  await signUp(page);
  await expect(page).toHaveURL(/\/painel$/);
  await expect(page.getByText("Você ainda não comprou nenhuma conta.")).toBeVisible();

  await page.goto("/fortnite?sort=price_asc");
  await page.locator("article h3 a").first().click();
  await expect(page).toHaveURL(/\/conta\/\d+$/);
  await page.getByRole("button", { name: "Comprar com PIX" }).click();

  await expect(page).toHaveURL(/\/checkout\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("status")).toHaveText("Aguardando PIX");
  await expect(page.getByLabel("PIX copia e cola")).toHaveValue(/PIX-DEV/);
  expect(hydrationErrors).toEqual([]);

  await page.getByRole("button", { name: "Simular pagamento (modo de teste)" }).click();
  await expect(page.getByRole("status")).toHaveText("Entregue", { timeout: 45_000 });

  await page.getByRole("link", { name: "Ver login e senha" }).click();
  await expect(page).toHaveURL(/\/painel#pedido-/);
  await page.getByRole("button", { name: "Mostrar login e senha" }).click();
  await expect(page.getByText(/^demo_\d+$/)).toBeVisible();
  await expect(page.getByText(/^demo-pass-\d+$/)).toBeVisible();
});

test("another user cannot see someone else's order", async ({ page, browser }) => {
  await signUp(page);
  await page.goto("/steam?sort=price_asc");
  await page.locator("article h3 a").first().click();
  await page.getByRole("button", { name: "Comprar com PIX" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const orderUrl = page.url();
  const orderId = orderUrl.split("/").pop() ?? "";

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signUp(otherPage);
  await expect(otherPage).toHaveURL(/\/painel$/);
  await otherPage.goto(orderUrl);
  await expect(otherPage.getByText("Essa página não existe")).toBeVisible();
  const status = await otherPage.request.get(`/api/orders/${orderId}`);
  expect(status.status()).toBe(404);
  await other.close();
});
