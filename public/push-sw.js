/* Push-уведомления владельцу (подключается к service worker через workbox importScripts, vite.config.ts).
   Текст приходит зашифрованным из «сейфа»: { title, body, url, tag } — без имени и телефона клиента. */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const url = data.url || "/";
  const slug = (url.match(/^\/s\/([a-z0-9-]+)\//) || [])[1];
  event.waitUntil(
    self.registration.showNotification(data.title || "Онлайн-запись", {
      body: data.body || "",
      tag: data.tag,
      renotify: Boolean(data.tag),
      icon: slug ? `/s/${slug}/icon-192.png` : undefined,
      badge: slug ? `/s/${slug}/icon-192.png` : undefined,
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const same = list.find((c) => c.url.startsWith(url));
      if (same) return same.focus();
      return self.clients.openWindow(url);
    }),
  );
});
