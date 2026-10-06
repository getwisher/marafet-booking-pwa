import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { StudioLayout } from "./components/StudioLayout.tsx";
import { BookPage } from "./pages/BookPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { MyBookingPage } from "./pages/MyBookingPage.tsx";
import { PromoPage } from "./pages/PromoPage.tsx";
import { ServicesPage } from "./pages/ServicesPage.tsx";

// редкие и тяжёлые экраны грузятся по требованию: клиенту записи они не нужны
const CatalogPage = lazy(() => import("./pages/CatalogPage.tsx").then((m) => ({ default: m.CatalogPage })));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage.tsx").then((m) => ({ default: m.PrivacyPage })));
const OwnerPage = lazy(() => import("./pages/owner/OwnerPage.tsx").then((m) => ({ default: m.OwnerPage })));

function Later({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="container section"><div className="skeleton" style={{ height: 200 }} /></div>}>{children}</Suspense>;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Later><CatalogPage /></Later>} />
      <Route path="/s/:slug" element={<StudioLayout />}>
        <Route index element={<HomePage />} />
        <Route path="uslugi" element={<ServicesPage />} />
        <Route path="zapis" element={<BookPage />} />
        <Route path="moya-zapis" element={<MyBookingPage />} />
        <Route path="kabinet" element={<Later><OwnerPage /></Later>} />
        <Route path="promo/:id" element={<PromoPage />} />
        <Route path="privacy" element={<Later><PrivacyPage /></Later>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
