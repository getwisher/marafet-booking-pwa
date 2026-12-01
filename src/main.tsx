import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import { registerSW } from "virtual:pwa-register";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import "./styles/fonts.css";
import "./styles/app.css";
import "./styles/editorial.css";
import { App } from "./App.tsx";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

// Слабое устройство или «меньше прозрачности» — стекло без размытия (backdrop-filter), см. app.css :root[data-lite]
const nav = navigator as Navigator & { deviceMemory?: number };
if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2 || matchMedia("(prefers-reduced-transparency: reduce)").matches) {
  document.documentElement.dataset.lite = "";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* синхронное обновление адреса — нужно плавным переходам (src/lib/viewTransition.ts) */}
      <BrowserRouter useTransitions={false}>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);

// Service worker: установка на телефон и работа без сети там, где возможно.
if ("serviceWorker" in navigator) registerSW({ immediate: true });
