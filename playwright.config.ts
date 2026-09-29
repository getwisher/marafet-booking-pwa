import { defineConfig, devices } from "@playwright/test";

/**
 * Проверки в тестовом режиме данных (memory):
 *  - mobile / desktop — сценарии на dev-сервере (5180), телефон 390px и компьютер 1440px;
 *  - pwa — манифест и service worker на production-сборке (vite preview, 5181).
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { reducedMotion: "reduce", trace: "retain-on-failure", locale: "ru-RU" },
  projects: [
    {
      name: "mobile",
      testIgnore: /(pwa|cloud)\.spec/,
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, baseURL: "http://127.0.0.1:5180" },
    },
    {
      name: "desktop",
      testIgnore: /(pwa|cloud)\.spec/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: "http://127.0.0.1:5180" },
    },
    {
      name: "cloud",
      testMatch: /cloud\.spec/,
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, baseURL: "http://127.0.0.1:5183" },
    },
    {
      name: "pwa",
      testMatch: /pwa\.spec/,
      use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:5181" },
    },
  ],
  webServer: process.env.CLOUD ? [] : [
    { command: "npx vite", url: "http://127.0.0.1:5180/s/marafet45/", reuseExistingServer: true, timeout: 120_000 },
    {
      command: "npx vite build --mode e2e && npx vite preview",
      url: "http://127.0.0.1:5181/s/marafet45/",
      reuseExistingServer: true,
      timeout: 240_000,
    },
  ],
});
