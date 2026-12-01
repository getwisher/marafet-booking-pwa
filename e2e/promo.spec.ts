import { expect, test, type Page } from "@playwright/test";

/**
 * Акции: владелец создаёт акцию в кабинете (в тестовом режиме акций в файлах студий нет),
 * на главной видна только действующая, со страницы акции клиент записывается, в кабинете видна метка и счётчик.
 * Две студии: marafet45 (classic) и luna-nails (editorial).
 */
const STUDIOS = [
  { slug: "marafet45", service: "Химчистка салона", style: "classic" },
  { slug: "luna-nails", service: "«Всё включено» для новых клиентов", style: "editorial" },
] as const;

const shot = (page: Page, name: string) => page.screenshot({ path: `screenshots/${name}-${test.info().project.name}.png`, fullPage: true });

const isoDay = (shiftDays: number) => {
  const d = new Date(Date.now() + shiftDays * 86_400_000);
  return d.toISOString().slice(0, 10);
};

for (const st of STUDIOS) {
  test(`акции: от создания в кабинете до записи с меткой (${st.slug})`, async ({ page }) => {
    const base = `/s/${st.slug}`;
    await page.goto(`${base}/`);
    await page.evaluate((slug) => {
      localStorage.clear();
      sessionStorage.clear();
      // акции — функция тарифа «Студия»; в тестовом режиме тариф задаётся в хранилище браузера
      localStorage.setItem(`detailing-booking:memory:v1:${slug}`, JSON.stringify({ overrides: { plan: "studio" }, bookings: [], payments: [] }));
    }, st.slug);

    // пока акций нет, блока на главной нет
    await page.goto(`${base}/`);
    await expect(page.getByRole("heading", { name: "Акции" }).or(page.getByRole("heading", { name: "Выгодно сейчас" }))).toHaveCount(0);

    // владелец создаёт две акции: действующую и истёкшую
    await page.goto(`${base}/kabinet`);
    await page.getByLabel("Логин").fill("marafet45");
    await page.getByLabel("Пароль").fill("demo-marafet-2026");
    await page.getByRole("button", { name: "Войти" }).click();
    await page.getByRole("tab", { name: "Акции" }).click();

    await page.getByRole("button", { name: "Добавить акцию" }).click();
    await page.getByRole("button", { name: "Сохранить акции" }).click();
    await expect(page.getByRole("alert")).toContainText("введите название");

    await page.getByLabel("Заголовок").first().fill("Осенний комплекс");
    await page.getByLabel("Описание").first().fill("Выгодная цена до конца срока. Количество мест ограничено.");
    await page.getByRole("checkbox", { name: st.service }).first().check();
    await page.getByLabel("Цена по акции, ₽").first().fill("1250");
    await page.getByLabel("Старая цена, ₽").first().fill("2500");

    await page.getByRole("button", { name: "Добавить акцию" }).click();
    await page.getByLabel("Заголовок").nth(1).fill("Прошлогодняя акция");
    await page.getByRole("checkbox", { name: st.service }).nth(1).check();
    await page.getByLabel("Последний день акции").nth(1).fill(isoDay(-3));
    await page.getByRole("button", { name: "Сохранить акции" }).click();
    await expect(page.getByRole("status")).toContainText("Сохранено");
    await expect(page.getByText("Срок закончился, на сайте не показывается")).toBeVisible();
    await shot(page, `07-owner-promos-${st.slug}`);

    // на главной — только действующая
    await page.goto(`${base}/`);
    const cards = page.getByTestId("promo-card");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Осенний комплекс");
    await expect(cards.first()).toContainText("осталось 14 дней");
    await expect(page.getByText("Прошлогодняя акция")).toHaveCount(0);
    await cards.first().scrollIntoViewIfNeeded();
    await page.locator('section[aria-labelledby="promo-title"]').screenshot({ path: `screenshots/08-promo-home-${st.slug}-${test.info().project.name}.png` });

    // страница акции: срок и кнопка
    await cards.first().click();
    await expect(page).toHaveURL(/\/promo\//);
    await expect(page.getByTestId("promo-deadline")).toContainText("осталось 14 дней");
    await expect(page.getByRole("heading", { name: "Осенний комплекс" })).toBeVisible();
    await shot(page, `09-promo-page-${st.slug}`);

    // «Записаться» открывает запись с уже выбранной услугой
    await page.getByTestId("promo-book").click();
    await expect(page.getByRole("heading", { name: "2. Дата и время" })).toBeVisible();
    await expect(page.getByText("Осенний комплекс").first()).toBeVisible();
    const slot = page.locator(".slot:not(.busy)").first();
    await expect(slot).toBeVisible();
    const time = (await slot.locator(".t").textContent())!.trim();
    await slot.click();
    await page.getByRole("button", { name: new RegExp(`Дальше · ${time}`) }).click();
    await expect(page.getByRole("heading", { name: "3. Ваши данные" })).toBeVisible();
    await page.getByLabel("Имя").fill("Анна");
    await page.getByLabel("Телефон").fill("+7 919 000-00-01");
    const car = page.getByLabel("Автомобиль");
    if (await car.count()) await car.fill("Kia Rio");
    await expect(page.getByLabel("Проверьте запись")).toContainText("Осенний комплекс");
    await page.getByRole("button", { name: "Подтвердить запись" }).click();
    await expect(page.getByText("Вы записаны.")).toBeVisible();

    // в кабинете у записи метка акции, во вкладке записей счётчик по акциям
    await page.goto(`${base}/kabinet`);
    await page.getByRole("button", { name: "Неделя" }).click();
    const loaded = page.getByTestId("owner-booking").or(page.getByText("Записей нет.")).first();
    for (let i = 0; i < 3; i++) {
      await expect(loaded).toBeVisible();
      if ((await page.getByTestId("promo-tag").count()) > 0) break;
      await page.getByRole("button", { name: "Вперёд" }).click();
      await page.waitForTimeout(300);
    }
    await expect(page.getByTestId("promo-tag").first()).toContainText("Осенний комплекс");
    await expect(page.getByTestId("promo-stats")).toContainText("Осенний комплекс");
    await expect(page.getByTestId("promo-stats").locator("b").first()).toHaveText("1");
    await shot(page, `10-owner-promo-stats-${st.slug}`);

    // выключенная акция скрывается с главной
    await page.getByRole("tab", { name: "Акции" }).click();
    await page.getByRole("checkbox", { name: "включена" }).first().uncheck();
    await page.getByRole("button", { name: "Сохранить акции" }).click();
    await expect(page.getByRole("status")).toContainText("Сохранено");
    await page.goto(`${base}/`);
    await expect(page.getByTestId("promo-card")).toHaveCount(0);

    // у истёкшей акции страница не даёт записаться по акции
    const gone = await page.evaluate((slug) => {
      const raw = JSON.parse(localStorage.getItem(`detailing-booking:memory:v1:${slug}`)!);
      return raw.overrides.promos.map((p: { id: string }) => p.id);
    }, st.slug);
    await page.goto(`${base}/promo/${gone[1]}`);
    await expect(page.getByRole("heading", { name: "Акция закончилась" })).toBeVisible();
  });
}
