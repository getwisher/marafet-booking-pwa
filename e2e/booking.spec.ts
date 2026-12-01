import { expect, test, type Page } from "@playwright/test";

const BASE = "/s/marafet45";
const shot = (page: Page, name: string, fullPage = false) =>
  page.screenshot({ path: `screenshots/${name}-${test.info().project.name}.png`, fullPage });

/** Доходит до шага «Ваши данные» и возвращает выбранное время. */
async function pickFirstSlot(page: Page, service = "Химчистка салона"): Promise<string> {
  return (await pickFirstSlotWithDate(page, service)).time;
}

async function pickFirstSlotWithDate(page: Page, service = "Химчистка салона", laterDate = false): Promise<{ time: string; dateIndex: number }> {
  await page.goto(`${BASE}/zapis`);
  await expect(page.getByRole("heading", { name: "Запись в студию" })).toBeVisible();
  await page.getByRole("button", { name: new RegExp(service) }).click();
  await expect(page.locator('.date-btn[aria-pressed="true"]')).toBeVisible();
  // дата через несколько дней: запись точно можно отменить онлайн (правило «за 3 ч»)
  if (laterDate) await page.locator(".date-btn:not([disabled])").nth(3).click();
  const dateIndex = await page.locator(".date-btn").evaluateAll((els) => els.findIndex((e) => e.getAttribute("aria-pressed") === "true"));
  const slot = page.locator(".slot:not(.busy)").first();
  await expect(slot).toBeVisible();
  const time = (await slot.locator(".t").textContent())!.trim();
  await slot.click();
  await page.getByRole("button", { name: new RegExp(`Дальше · ${time}`) }).click();
  await expect(page.getByRole("heading", { name: "3. Ваши данные" })).toBeVisible();
  return { time, dateIndex };
}

async function fillCustomer(page: Page, name = "Иван") {
  await page.getByLabel("Имя").fill(name);
  await page.getByLabel("Телефон").fill("+7 919 000-00-00");
  await page.getByLabel("Автомобиль").fill("Kia Rio");
}

test.beforeEach(async ({ page }) => {
  await page.goto(`${BASE}/`);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test("главная: фото, название, услуги с ценами, адрес, кнопки записи", async ({ page }, info) => {
  await page.goto(`${BASE}/`);
  await expect(page.getByRole("heading", { level: 1, name: "МАРАФЕТ_45" })).toBeVisible();
  const heroCta = page.locator(".hero .hero-cta");
  await expect(heroCta).toBeVisible();
  await expect(heroCta).toHaveClass(/glass/);
  // кнопка на фото видна на первом экране и не перекрыта нижней панелью
  const box = (await heroCta.boundingBox())!;
  const vh = page.viewportSize()!.height;
  expect(box.y + box.height).toBeLessThan(info.project.name === "mobile" ? vh - 84 : vh);
  await expect(page.getByRole("heading", { name: "Запись в студию" })).toBeVisible();
  await expect(page.getByText("от 1 500 ₽").first()).toBeVisible();
  await expect(page.getByText("ул. Кремлёва, 6б, бокс 2").first()).toBeVisible();
  await expect(page.getByText("ежедневно 10:00–20:00").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Фото работ" })).toBeVisible();
  // нет горизонтальной прокрутки
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const nav = page.getByRole("navigation", { name: "Навигация" });
  if (info.project.name === "mobile") {
    await expect(nav).toBeVisible();
    await expect(nav).toHaveClass(/glass/);
    // панель не закрывает содержимое: низ страницы виден над панелью
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footer = (await page.locator(".footer").boundingBox())!;
    const navBox = (await nav.boundingBox())!;
    expect(footer.y + footer.height).toBeLessThanOrEqual(navBox.y + 1);
    await page.evaluate(() => window.scrollTo(0, 0));
  } else {
    await expect(nav).toBeHidden();
  }
  await shot(page, "01-home");
});

test("запись: услуга → дата → время → данные → подтверждение; двойное нажатие не создаёт копию", async ({ page }) => {
  // короткая услуга (1 ч): после записи в этот день остаётся свободное время, занятое видно в сетке
  const { time, dateIndex } = await pickFirstSlotWithDate(page, "Полоса на лобовое", true);
  await shot(page, "02-booking-form");
  // пустая форма — ошибки текстом
  await page.getByRole("button", { name: "Подтвердить запись" }).click();
  await expect(page.getByText("Введите имя")).toBeVisible();
  await fillCustomer(page);
  await page.getByRole("button", { name: "Подтвердить запись" }).dblclick();
  await expect(page.getByText("Вы записаны.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Полоса на лобовое" })).toBeVisible();
  await expect(page.getByText(new RegExp(`, ${time}$`)).first()).toBeVisible();
  // напоминание через календарь — функция «Студии», у бесплатного тарифа его нет
  await expect(page.getByText("Напомнить за сутки?")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /В календарь телефона/ })).toHaveCount(0);
  await shot(page, "03-my-booking");
  const count = await page.evaluate(() => JSON.parse(localStorage.getItem("detailing-booking:memory:v1:marafet45")!).bookings.length);
  expect(count).toBe(1);

  // занятое время отмечено явно и недоступно
  await page.goto(`${BASE}/zapis?service=tint-strip`);
  await page.locator(".date-btn").nth(dateIndex).click();
  const busy = page.locator(".slot.busy", { hasText: time }).first();
  await expect(busy).toBeVisible();
  await expect(busy).toBeDisabled();
  await expect(busy).toContainText("занято");
  await shot(page, "04-slots-busy");

  // отмена по правилам студии
  await page.goto(`${BASE}/moya-zapis`);
  await page.getByRole("button", { name: "Отменить запись" }).click();
  await page.getByRole("button", { name: "Да, отменить запись" }).click();
  await expect(page.getByText("Отменена")).toBeVisible();
});

test("два человека выбрали одно время — успешна только одна запись", async ({ page, context }) => {
  const other = await context.newPage();
  const timeA = await pickFirstSlot(page);
  const timeB = await pickFirstSlot(other);
  expect(timeB).toBe(timeA);
  await fillCustomer(page, "Первый");
  await fillCustomer(other, "Второй");
  await page.getByRole("button", { name: "Подтвердить запись" }).click();
  await expect(page.getByText("Вы записаны.")).toBeVisible();
  await other.getByRole("button", { name: "Подтвердить запись" }).click();
  await expect(other.getByRole("alert")).toContainText("только что заняли");
  // второму показан обновлённый список, где это время занято
  await expect(other.locator(".slot.busy", { hasText: timeA }).first()).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("detailing-booking:memory:v1:marafet45")!).bookings.length);
  expect(stored).toBe(1);
});

test("кабинет владельца видит запись, отмечает приём и оплату", async ({ page }) => {
  await pickFirstSlot(page);
  await fillCustomer(page, "Сергей");
  await page.getByRole("button", { name: "Подтвердить запись" }).click();
  await expect(page.getByText("Вы записаны.")).toBeVisible();

  await page.goto(`${BASE}/kabinet`);
  await page.getByLabel("Пароль").fill("wrong");
  await page.getByLabel("Логин").fill("marafet45");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("alert")).toContainText("Неверный логин или пароль");
  await page.getByLabel("Пароль").fill("demo-marafet-2026");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Кабинет владельца")).toBeVisible();

  await page.getByRole("button", { name: "Неделя" }).click();
  await expect(page.getByTestId("owner-booking").or(page.getByText("Записей нет.")).first()).toBeVisible();
  let item = page.getByTestId("owner-booking").filter({ hasText: "Сергей" });
  if ((await item.count()) === 0) {
    await page.getByRole("button", { name: "Вперёд" }).click();
    item = page.getByTestId("owner-booking").filter({ hasText: "Сергей" });
  }
  await expect(item).toBeVisible();
  await expect(item).toContainText("Химчистка салона");
  await item.getByRole("button", { name: "Машина принята" }).click();
  await expect(item).toContainText("Машина принята");
  await item.getByRole("button", { name: "Оплата / возврат" }).click();
  await item.getByLabel("Сумма, ₽").fill("3500");
  await item.getByRole("button", { name: "Сохранить" }).click();
  await expect(item).toContainText("Оплачено 3 500 ₽");
  await item.getByRole("button", { name: "Готово" }).click();
  await expect(item).toContainText("Готово");
  await expect(page.getByTestId("stat-done")).toHaveText("1");
  await shot(page, "05-owner");

  // помощник владельца отвечает по данным
  await page.getByRole("tab", { name: "Помощник" }).click();
  await page.getByRole("button", { name: "Сколько машин было на неделе?" }).click();
  await expect(page.locator(".msg-bot").last()).toContainText(/записей \d/);
});

test("владелец меняет фото работ: заменить одно, подпись одного, добавить карточку", async ({ page }) => {
  await page.goto(`${BASE}/kabinet`);
  await page.getByLabel("Логин").fill("marafet45");
  await page.getByLabel("Пароль").fill("demo-marafet-2026");
  await page.getByRole("button", { name: "Войти" }).click();
  await page.getByRole("tab", { name: "Фото работ" }).click();
  const cards = page.getByTestId("gallery-card");
  const before = await cards.count();
  const secondSrc = await cards.nth(1).locator("img").getAttribute("src");
  await cards.nth(0).getByLabel("Подпись").fill("Skoda Octavia · полировка, новая подпись");
  await cards.nth(0).getByRole("button", { name: "Сохранить подпись" }).click();
  await cards.nth(0).locator('input[type="file"]').setInputFiles("tenants/marafet45/photos/wax-cls.jpg");
  await expect(cards.nth(0).locator("img")).toHaveAttribute("src", /^data:image/);
  // остальные работы на месте
  await expect(cards).toHaveCount(before);
  await expect(cards.nth(1).locator("img")).toHaveAttribute("src", secondSrc!);
  await page.getByLabel("Фото", { exact: true }).setInputFiles("tenants/marafet45/photos/chem-rav4-after.jpg");
  await page.locator("#g-new-caption").fill("Toyota RAV4 · новая работа");
  await page.getByRole("button", { name: "Добавить" }).click();
  await expect(cards).toHaveCount(before + 1);
  await page.goto(`${BASE}/`);
  await expect(page.getByText("Skoda Octavia · полировка, новая подпись")).toBeVisible();
  await expect(page.getByText("Toyota RAV4 · новая работа")).toBeAttached();
});

test("помощник клиента: примеры-кнопки и ответы по настоящим данным", async ({ page }) => {
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: "Сколько стоит полировка?" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Помощник студии" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".msg-bot").last()).toContainText("Полировка кузова — от 10 000 ₽");
  await expect(dialog.getByText("упрощённый режим").first()).toBeVisible();
  await dialog.getByRole("button", { name: "Когда ближайшее окно?" }).click();
  await expect(dialog.locator(".msg-bot").last()).toContainText("На какую услугу");
  await dialog.getByRole("button", { name: "Ближайшее окно: Химчистка салона" }).click();
  await expect(dialog.locator(".msg-bot").last()).toContainText("Ближайшие свободные окна");
  await dialog.getByRole("button", { name: /Записаться на/ }).click();
  await expect(page.getByRole("heading", { name: "3. Ваши данные" }).or(page.getByRole("heading", { name: "2. Дата и время" }))).toBeVisible();
});
