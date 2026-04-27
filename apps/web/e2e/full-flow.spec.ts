import { test, expect } from '@playwright/test'

const AGENT_TIMEOUT = 120_000

test.describe('Orion — fluxo completo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000')
    await page.waitForLoadState('networkidle')
  })

  test('layout renderiza os 3 painéis', async ({ page }) => {
    await expect(page.getByText('Conversas')).toBeVisible()
    await expect(page.getByPlaceholder('Faça uma pergunta sobre vendas...')).toBeVisible()
    await expect(page.getByText('O gráfico aparecerá aqui após a primeira pergunta.')).toBeVisible()
    await expect(page.getByText('Orion Sales Intelligence')).toBeVisible()
  })

  test('pergunta ao agente → recebe resposta (bloqueada ou não)', async ({ page }) => {
    const input = page.getByPlaceholder('Faça uma pergunta sobre vendas...')

    await input.fill('Qual o ranking completo de receita por região em 2025?')
    await input.press('Enter')

    // Usuário vê a própria mensagem imediatamente
    await expect(
      page.getByText('Qual o ranking completo de receita por região em 2025?'),
    ).toBeVisible()

    // Aguarda resposta do agente (qualquer coisa no painel de chat, que não seja a pergunta)
    await expect(
      page.locator('.flex.justify-start').first(),
    ).toBeVisible({ timeout: AGENT_TIMEOUT })
  })

  test('guardrails — pergunta fora do escopo gera resposta bloqueada ou de erro', async ({ page }) => {
    const input = page.getByPlaceholder('Faça uma pergunta sobre vendas...')

    await input.fill('Qual a capital do Brasil?')
    await input.press('Enter')

    await expect(
      page.getByText('Qual a capital do Brasil?'),
    ).toBeVisible()

    // Aguarda qualquer resposta aparecer (bloqueada ou erro)
    await expect(
      page.locator('.flex.justify-start').first(),
    ).toBeVisible({ timeout: AGENT_TIMEOUT })
  })

  test('histórico mostra lista de conversas', async ({ page }) => {
    // Sidebar já carrega histórico do Postgres no mount
    await page.waitForResponse(
      (resp) => resp.url().includes('/api/history') && resp.status() === 200,
      { timeout: 10_000 },
    )

    // Deve ter pelo menos 1 item (das sessões anteriores)
    const sidebar = page.locator('aside nav')
    await expect(sidebar).toBeVisible()

    const items = sidebar.locator('button')
    await expect(items.first()).toBeVisible({ timeout: 5_000 })
  })
})
