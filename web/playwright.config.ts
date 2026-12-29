import { defineConfig, devices } from "@playwright/test"

// Roda contra a aplicação completa, com API e PostgreSQL de verdade (docker compose, PERFIL=demo).
export default defineConfig({
  testDir: "e2e",
  workers: 1, // os testes dividem o mesmo banco
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: process.env.URL_WEB ?? "http://localhost:8000",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.CHROMIUM },
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
})
