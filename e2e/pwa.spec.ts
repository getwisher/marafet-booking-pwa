import { expect, test } from "@playwright/test";

test("PWA: свой манифест студии, иконки и service worker", async ({ page, request }) => {
  await page.goto("/s/marafet45/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/s/marafet45/manifest.webmanifest");
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({
    name: "МАРАФЕТ_45",
    short_name: "Марафет",
    start_url: "/s/marafet45/",
    scope: "/s/marafet45/",
    display: "standalone",
    theme_color: "#121315",
  });
  for (const icon of manifest.icons as { src: string; sizes: string }[]) {
    const res = await request.get(icon.src);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/s/marafet45/icon-180.png");
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe("http://127.0.0.1:5181/");
  // после загрузки страница открывается без сети из кэша service worker
  await page.reload();
  await page.goto("/s/marafet45/uslugi");
  await expect(page.getByRole("heading", { name: "Услуги и цены" })).toBeVisible();
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Услуги и цены" })).toBeVisible();
  await page.context().setOffline(false);
});
