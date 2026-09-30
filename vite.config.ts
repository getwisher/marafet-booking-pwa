import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { tenantPwa } from "./build/tenantPwa.ts";

export default defineConfig({
  resolve: {
    alias: { "@core": fileURLToPath(new URL("./supabase/functions/_shared/core", import.meta.url)) },
  },
  server: { host: "127.0.0.1", port: 5180, strictPort: true },
  preview: { host: "127.0.0.1", port: 5181, strictPort: true },
  plugins: [
    react(),
    tenantPwa(),
    VitePWA({
      // манифесты — свои у каждой студии (build/tenantPwa.ts)
      manifest: false,
      injectRegister: false,
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,svg}", "s/*/icon-*.png"],
        globIgnores: ["s/*/index.html"],
        navigateFallback: null,
        // push-уведомления владельцу: показ и открытие кабинета по нажатию
        importScripts: ["push-sw.js"],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "pages", networkTimeoutSeconds: 4, expiration: { maxEntries: 30 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith("manifest.webmanifest"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "manifests" },
          },
          {
            urlPattern: ({ request }) => request.destination === "image",
            handler: "CacheFirst",
            options: { cacheName: "images", expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "fonts", expiration: { maxEntries: 30 } },
          },
          {
            // публичные данные студии (услуги, цены, фото) — показываем из кэша без сети
            urlPattern: ({ url, request }) => request.method === "GET" && url.pathname.startsWith("/rest/v1/"),
            handler: "NetworkFirst",
            options: { cacheName: "studio-data", networkTimeoutSeconds: 5, expiration: { maxEntries: 60 } },
          },
        ],
      },
    }),
  ],
  build: { target: "es2022", chunkSizeWarningLimit: 900 },
});
