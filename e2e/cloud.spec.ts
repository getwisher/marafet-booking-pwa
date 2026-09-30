/**
 * Живая проверка интерфейса против облачного Supabase:
 *   npx vite --mode supabase --port 5183   (в другом окне)
 *   CLOUD=1 npx playwright test --project=cloud
 * Пароль тестового владельца берётся из .secrets/owner-marafet45.txt (не коммитится).
 */
import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.skip(!process.env.CLOUD, "только при CLOUD=1");

test("облако: запись клиента → кабинет владельца видит её → отмена владельцем", async ({ page }) => {
  test.setTimeout(180_000);
  const customer = `Облачный тест ${Date.now().toString(36)}`; // уникально: в облаке остаются записи прошлых прогонов
  // и номер уникальный: на один номер — не больше 3 будущих записей (защита от спама)
  const phone = `+7 900 ${String(Date.now()).slice(-7, -4)}-${String(Date.now()).slice(-4, -2)}-${String(Date.now()).slice(-2)}`;
  await page.goto("/s/marafet45/");
  await expect(page.getByRole("heading", { level: 1, name: "МАРАФЕТ_45" })).toBeVisible({ timeout: 30_000 });
  // фото и логотип идут из Supabase Storage (из РФ — несколько секунд): снимок только после их загрузки
  for (const img of [page.locator(".hero-photo"), page.locator(".topbar-logo img")]) {
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 30_000 }).toBe(true);
  }
  await page.screenshot({ path: "screenshots/06-cloud-home-mobile.png" });

  await page.goto("/s/marafet45/zapis");
  await page.getByRole("button", { name: /Полоса на лобовое/ }).click();
  await expect(page.locator('.date-btn[aria-pressed="true"]')).toBeVisible({ timeout: 30_000 });
  await page.locator(".date-btn:not([disabled])").nth(6).click();
  const slot = page.locator(".slot:not(.busy)").first();
  await expect(slot).toBeVisible({ timeout: 30_000 });
  const time = (await slot.locator(".t").textContent())!.trim();
  await slot.click();
  await page.getByRole("button", { name: new RegExp(`Дальше · ${time}`) }).click();
  await page.getByLabel("Имя").fill(customer);
  await page.getByLabel("Телефон").fill(phone);
  await page.getByLabel("Автомобиль").fill("Lada Vesta");
  await page.getByRole("button", { name: "Подтвердить запись" }).dblclick();
  await expect(page.getByText("Вы записаны.")).toBeVisible({ timeout: 30_000 });

  const secret = ".secrets/owner-marafet45.txt";
  test.skip(!existsSync(secret), "нет пароля тестового владельца");
  const txt = readFileSync(secret, "utf8");
  await page.goto("/s/marafet45/kabinet");
  await page.getByLabel("Почта").fill(txt.match(/Почта: (.+)/)![1].trim());
  await page.getByLabel("Пароль").fill(txt.match(/Пароль: (.+)/)![1].trim());
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Кабинет владельца")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Неделя" }).click();
  await expect(page.getByTestId("owner-booking").or(page.getByText("Записей нет.")).first()).toBeVisible({ timeout: 30_000 });
  let item = page.getByTestId("owner-booking").filter({ hasText: customer });
  for (let i = 0; i < 2 && (await item.count()) === 0; i++) {
    await page.getByRole("button", { name: "Вперёд" }).click();
    await expect(page.getByTestId("owner-booking").or(page.getByText("Записей нет.")).first()).toBeVisible({ timeout: 30_000 });
    item = page.getByTestId("owner-booking").filter({ hasText: customer });
  }
  await expect(item).toHaveCount(1);
  await page.screenshot({ path: "screenshots/07-cloud-owner-mobile.png" });
  await item.getByRole("button", { name: "Отменить" }).click();
  await expect(page.getByText(/Отменённые/)).toBeVisible({ timeout: 30_000 });
});
