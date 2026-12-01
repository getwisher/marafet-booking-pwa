import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/** «Поделиться»: ссылки с копированием, QR-коды для печати (PNG), готовые тексты. Студии: classic и editorial. */
const STUDIOS = [
  { slug: "marafet45", service: "Химчистка салона" },
  { slug: "luna-nails", service: "«Всё включено» для новых клиентов" },
] as const;

for (const st of STUDIOS) {
  test(`поделиться: ссылки, QR и тексты (${st.slug})`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    const base = `/s/${st.slug}`;
    await page.goto(`${base}/`);
    await page.evaluate((slug) => {
      localStorage.clear();
      sessionStorage.clear();
      // ссылки на акции — функция тарифа «Студия»; в тестовом режиме тариф задаётся в хранилище браузера
      localStorage.setItem(`detailing-booking:memory:v1:${slug}`, JSON.stringify({ overrides: { plan: "studio" }, bookings: [], payments: [] }));
    }, st.slug);
    await page.goto(`${base}/kabinet`);
    await page.getByLabel("Логин").fill("marafet45");
    await page.getByLabel("Пароль").fill("demo-marafet-2026");
    await page.getByRole("button", { name: "Войти" }).click();

    // акция, чтобы появились её ссылка, QR и пост
    await page.getByRole("tab", { name: "Акции" }).click();
    await page.getByRole("button", { name: "Добавить акцию" }).click();
    await page.getByLabel("Заголовок").first().fill("Осенний комплекс");
    await page.getByRole("checkbox", { name: st.service }).first().check();
    await page.getByLabel("Цена по акции, ₽").first().fill("1250");
    await page.getByRole("button", { name: "Сохранить акции" }).click();
    await expect(page.getByRole("status")).toContainText("Сохранено");

    await page.getByRole("tab", { name: "Поделиться" }).click();
    const origin = new URL(page.url()).origin;
    await expect(page.getByTestId("share-link")).toHaveCount(3);
    await expect(page.getByLabel("Онлайн-запись")).toHaveValue(`${origin}${base}/zapis`);
    await expect(page.getByLabel("Акция: Осенний комплекс")).toHaveValue(new RegExp(`${base}/promo/`));

    // копирование
    await page.getByTestId("copy-book").click();
    await expect(page.getByTestId("copy-book")).toContainText("Скопировано");
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (clip !== null) expect(clip).toBe(`${origin}${base}/zapis`);

    // тексты
    await expect(page.getByTestId("post-book")).toHaveValue(/Теперь можно записаться онлайн/);
    await expect(page.getByTestId("post-book")).toHaveValue(new RegExp(`${base}/zapis`));
    await expect(page.getByTestId("post-promo-" + (await page.getByLabel("Акция: Осенний комплекс").inputValue()).split("/").pop())).toHaveValue(/Осенний комплекс/);

    // QR: две карточки, PNG скачивается, это настоящий PNG не меньше 1000 px
    const cards = page.getByTestId("qr-card");
    await expect(cards).toHaveCount(2);
    await expect(cards.first().locator("img")).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), cards.first().getByTestId("qr-download").click()]);
    expect(download.suggestedFilename()).toBe(`qr-${st.slug}-book.png`);
    const file = readFileSync((await download.path())!);
    expect(file.subarray(1, 4).toString()).toBe("PNG");
    expect(file.readUInt32BE(16)).toBeGreaterThanOrEqual(1000);
    // без подписи — квадрат
    await cards.first().getByRole("checkbox").uncheck();
    await expect(cards.first().locator("img")).toBeVisible();
    const [plain] = await Promise.all([page.waitForEvent("download"), cards.first().getByTestId("qr-download").click()]);
    const png = readFileSync((await plain.path())!);
    expect(png.readUInt32BE(16)).toBe(png.readUInt32BE(20));

    await expect(page.getByText("Куда поставить ссылку")).toBeVisible();
    await page.screenshot({ path: `screenshots/11-share-${st.slug}-${test.info().project.name}.png`, fullPage: true });
  });
}
