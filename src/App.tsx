import { Navigate, Route, Routes } from "react-router";
import { StudioLayout } from "./components/StudioLayout.tsx";
import { BookPage } from "./pages/BookPage.tsx";
import { CatalogPage } from "./pages/CatalogPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { MyBookingPage } from "./pages/MyBookingPage.tsx";
import { PromoPage } from "./pages/PromoPage.tsx";
import { PrivacyPage } from "./pages/PrivacyPage.tsx";
import { ServicesPage } from "./pages/ServicesPage.tsx";
import { OwnerPage } from "./pages/owner/OwnerPage.tsx";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CatalogPage />} />
      <Route path="/s/:slug" element={<StudioLayout />}>
        <Route index element={<HomePage />} />
        <Route path="uslugi" element={<ServicesPage />} />
        <Route path="zapis" element={<BookPage />} />
        <Route path="moya-zapis" element={<MyBookingPage />} />
        <Route path="kabinet" element={<OwnerPage />} />
        <Route path="promo/:id" element={<PromoPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
