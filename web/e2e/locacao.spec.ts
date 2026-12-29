import { expect, test, type Page } from "@playwright/test"

async function entrar(page: Page, login: string) {
  await page.goto("/")
  await page.getByLabel("Usuário").fill(login)
  await page.getByLabel("Senha").fill("locadora-demo")
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page.getByRole("heading", { name: /na rua/ })).toBeVisible()
}

test("senha errada mostra o motivo e não entra", async ({ page }) => {
  await page.goto("/frota")
  await page.getByLabel("Usuário").fill("ninguem")
  await page.getByLabel("Senha").fill("errada")
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page.getByRole("alert")).toHaveText("Usuário ou senha incorretos.")
})

test("aluga para um cliente novo, devolve com avaria e a gestão libera o carro", async ({ page }) => {
  const nome = `Cliente ${Date.now()}`
  await entrar(page, "gestor")

  await page.getByRole("link", { name: "Frota" }).click()
  await page.getByRole("searchbox", { name: "Buscar veículo" }).fill("SFT2C45")
  await page.getByRole("link", { name: "Alugar" }).click()

  // Sem cliente, o contrato não abre.
  await page.getByRole("button", { name: "Abrir contrato" }).click()
  await expect(page.getByText("Escolha quem vai alugar o carro.")).toBeVisible()

  await page.getByRole("combobox", { name: "Cliente" }).click()
  await page.getByRole("button", { name: "Cadastrar cliente" }).click()
  await page.getByLabel("Nome completo").fill(nome)
  await page.getByLabel("CPF").fill("11122233344")
  await page.getByLabel("CNH").fill("01234567890")
  await page.getByLabel("Celular").fill("(62) 09000-0000")
  await page.getByRole("dialog").getByRole("button", { name: "Cadastrar cliente" }).click()
  await expect(page.getByRole("dialog")).toBeHidden()

  await expect(page.getByRole("region", { name: "Resumo do contrato" })).toContainText("R$ 359,70") // 3 x 119,90
  await page.getByRole("button", { name: "Abrir contrato" }).click()

  const ficha = page.getByRole("dialog", { name: nome })
  await expect(ficha).toContainText("Em andamento")
  await ficha.getByLabel("Quilometragem no painel").fill("9500")
  await ficha.getByLabel("Voltou com avaria").check()
  await ficha.getByLabel("O que aconteceu com o carro").fill("Risco na porta")
  await ficha.getByRole("button", { name: "Registrar devolução" }).click()
  await expect(ficha).toBeHidden()

  await page.getByRole("link", { name: "Frota" }).click()
  const linha = page.getByRole("listitem", { name: "SFT2C45" })
  await expect(linha).toContainText("Na oficina")
  await linha.getByRole("button", { name: "Liberar" }).click()
  await expect(linha).toContainText("Disponível")
  await expect(linha).toContainText("9.500")
})

test("operador não vê as ações da gestão", async ({ page }) => {
  await entrar(page, "operador")
  await page.getByRole("link", { name: "Frota" }).click()
  await expect(page.getByRole("listitem", { name: "ZXC9F33" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Editar" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Cadastrar veículo" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Liberar" })).toHaveCount(0)
})

test("sair apaga a sessão", async ({ page }) => {
  await entrar(page, "operador")
  await page.getByRole("button", { name: "Sair" }).click()
  await page.goto("/contratos")
  await expect(page.getByRole("heading", { name: "Entrar na locadora" })).toBeVisible()
})
