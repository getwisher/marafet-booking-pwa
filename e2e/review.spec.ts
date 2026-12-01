import { expect, test, type Page } from "@playwright/test";

/**
 * Отзывы: владелец задаёт ссылки на 2ГИС и Яндекс Карты, выполняет запись, копирует просьбу об отзыве;
 * у клиента на «Моей записи» появляется блок «Как прошёл визит?». Без ссылок блока нет.
 */
const STUDIOS = [
  { slug: "marafet45", service: "Химчистка салона" },
  { slug: "luna-nails", service: "«Всё включено» для новых клиентов" },
] as const;
const GIS = "https://2gis.ru/kurgan/firm/123/tab/reviews";
const YANDEX = "https://yandex.ru/maps/org/marafet/456/reviews/";

async function ownerLogin(page: Page, base: string) {
  await page.goto(`${base}/kabinet`);
  await page.getByLabel("Логин").fill("marafet45");
  await page.getByLabel("Пароль").fill("demo-marafet-2026");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Кабинет владельца")).toBeVisible();
}

for (const st of STUDIOS) {
  test(`отзывы после визита (${st.slug})`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    const base = `/s/${st.slug}`;
    await page.goto(`${base}/`);
    await page.evaluate((slug) => {
      localStorage.clear();
      sessionStorage.clear();
      // просьбы об отзыве — функция тарифа «Студия»; в тестовом режиме тариф задаётся в хранилище браузера
      localStorage.setItem(`detailing-booking:memory:v1:${slug}`, JSON.stringify({ overrides: { plan: "studio" }, bookings: [], payments: [] }));
    }, st.slug);

    // клиент записывается
    await page.goto(`${base}/zapis`);
    await page.getByRole("button", { name: new RegExp(st.service) }).click();
    await page.locator(".date-btn:not([disabled])").nth(1).click();
    const slot = page.locator(".slot:not(.busy)").first();
    await expect(slot).toBeVisible();
    const time = (await slot.locator(".t").textContent())!.trim();
    await slot.click();
    await page.getByRole("button", { name: new RegExp(`Дальше · ${time}`) }).click();
    await page.getByLabel("Имя").fill("Анна");
    await page.getByLabel("Телефон").fill("+7 919 000-00-02");
    const car = page.getByLabel("Автомобиль");
    if (await car.count()) await car.fill("Kia Rio");
    await page.getByRole("button", { name: "Подтвердить запись" }).click();
    await expect(page.getByText("Вы записаны.")).toBeVisible();
    await expect(page.getByTestId("review-block")).toHaveCount(0);

    // владелец: ссылки не заданы — подсказка; ссылка не https — ошибка
    await ownerLogin(page, base);
    await page.getByRole("button", { name: "Неделя" }).click();
    const loaded = page.getByTestId("owner-booking").or(page.getByText("Записей нет.")).first();
    for (let i = 0; i < 3; i++) {
      await expect(loaded).toBeVisible();
      if ((await page.getByTestId("owner-booking").filter({ hasText: "Анна" }).count()) > 0) break;
      await page.getByRole("button", { name: "Вперёд" }).click();
      await page.waitForTimeout(300);
    }
    const item = page.getByTestId("owner-booking").filter({ hasText: "Анна" });
    await expect(item.getByTestId("ask-review")).toHaveCount(0); // запись ещё не выполнена
    await item.getByRole("button", { name: /Клиент пришёл|Машина принята/ }).click();
    await item.getByRole("button", { name: "Готово" }).click();
    await item.getByTestId("ask-review").click();
    await expect(item.getByRole("status")).toContainText("Сначала добавьте ссылки на отзывы");
    await expect(page.getByTestId("review-block")).toHaveCount(0);

    await page.getByRole("tab", { name: "Студия" }).click();
    await page.getByLabel("Ссылка на отзыв в 2ГИС").fill("http://2gis.ru/x");
    await expect(page.getByText("Ссылка должна начинаться с https://")).toBeVisible();
    await expect(page.getByRole("button", { name: "Сохранить" }).first()).toBeDisabled();
    await page.getByLabel("Ссылка на отзыв в 2ГИС").fill(GIS);
    await page.getByLabel("Ссылка на отзыв на Яндекс Картах").fill(YANDEX);
    await page.getByRole("button", { name: "Сохранить" }).first().click();
    await expect(page.getByRole("status").filter({ hasText: "Сохранено" })).toBeVisible();

    // кнопка «Попросить отзыв» копирует текст со ссылками
    await page.getByRole("tab", { name: "Записи" }).click();
    await page.getByRole("button", { name: "Неделя" }).click();
    for (let i = 0; i < 3; i++) {
      await expect(loaded).toBeVisible();
      if ((await page.getByTestId("owner-booking").filter({ hasText: "Анна" }).count()) > 0) break;
      await page.getByRole("button", { name: "Вперёд" }).click();
      await page.waitForTimeout(300);
    }
    const done = page.getByTestId("owner-booking").filter({ hasText: "Анна" });
    await done.getByTestId("ask-review").click();
    await expect(done.getByRole("status")).toContainText("Текст скопирован");
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (clip !== null) {
      expect(clip).toContain(`2ГИС: ${GIS}`);
      expect(clip).toContain(`Яндекс Карты: ${YANDEX}`);
      expect(clip).not.toContain("Анна");
    }

    await done.screenshot({ path: `screenshots/13-review-owner-${st.slug}-${test.info().project.name}.png` });

    // клиент видит блок «Как прошёл визит?» с кнопками на карточки
    await page.goto(`${base}/moya-zapis`);
    const block = page.getByTestId("review-block");
    await expect(block).toBeVisible();
    await expect(block).toContainText("Как прошёл визит?");
    await expect(block.getByRole("link", { name: /2ГИС/ })).toHaveAttribute("href", GIS);
    await expect(block.getByRole("link", { name: /Яндекс Карты/ })).toHaveAttribute("href", YANDEX);
    // нижняя панель не закрывает конец страницы; снимок — с прокруткой вниз, чтобы fixed-панель легла у низа страницы
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.screenshot({ path: `screenshots/12-review-client-${st.slug}-${test.info().project.name}.png`, fullPage: true });

  });
}
