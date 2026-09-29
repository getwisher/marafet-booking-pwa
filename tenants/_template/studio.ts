/**
 * Шаблон новой студии. Команда `pnpm studio:new <имя> "<Название>"` копирует эту папку
 * и подставляет имя. Заполните поля с пометкой TODO, замените logo.png и photos/hero.jpg.
 */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  slug: "__SLUG__",
  status: "sample",
  sampleNote: "График, число боксов и длительность работ типовые — студия их ещё не подтвердила.",
  name: "__NAME__",
  shortName: "__NAME__".slice(0, 30),
  tagline: "Детейлинг: химчистка, полировка, керамика", // TODO
  description: "TODO: две-три фразы о студии — что делаете, чем отличаетесь.",
  city: "TODO город",
  address: "TODO улица, дом",
  timezone: "Asia/Yekaterinburg", // TODO часовой пояс города (Europe/Moscow, Asia/Novosibirsk…)
  contacts: {
    phoneDisplay: "+7 900 000-00-00", // TODO
    phoneE164: "+79000000000", // TODO
  },
  brand: {
    scheme: "dark",
    colors: {
      bg: "#121315",
      surface: "#1C1E21",
      surfaceRaised: "#282B2F",
      border: "#3A3E43",
      text: "#F2EEE6",
      textMuted: "#B4B0A8",
      primary: "#1F5FBF",
      primaryHover: "#194FA0",
      onPrimary: "#FFFFFF",
      accent: "#9CC8FF",
    },
    glassTint: "rgba(18, 19, 21, 0.78)",
    fonts: {
      heading: "Manrope",
      body: "Manrope",
      href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap",
    },
    radius: 8,
    logo: "logo.png",
    heroPhoto: "photos/hero.jpg",
  },
  // Реквизиты для политики конфиденциальности — обязательны для status: "ready" (студия — оператор данных).
  // legal: { operator: "ИП Иванов Иван Иванович", inn: "000000000000", email: "studio@example.ru" },
  infoCards: [
    { title: "TODO карточка 1", text: "Коротко о материалах или гарантии." },
    { title: "TODO карточка 2", text: "Как подготовить машину." },
    { title: "TODO карточка 3", text: "Чем студия отличается." },
  ],
  booking: { slotStepMinutes: 30, bufferMinutes: 30, minLeadMinutes: 60, horizonDays: 30, cancelUntilHours: 3, rules: [] },
  schedule: {
    week: {
      mon: { open: "10:00", close: "20:00" },
      tue: { open: "10:00", close: "20:00" },
      wed: { open: "10:00", close: "20:00" },
      thu: { open: "10:00", close: "20:00" },
      fri: { open: "10:00", close: "20:00" },
      sat: { open: "10:00", close: "20:00" },
      sun: { open: "10:00", close: "20:00" },
    },
    closedDates: [],
  },
  boxes: [{ id: "box-1", name: "Бокс 1" }],
  services: [
    {
      id: "himchistka",
      name: "Химчистка салона",
      category: "Салон",
      description: "TODO",
      price: { amount: 0, from: true }, // TODO цена только из прайса студии
      durationMinutes: 300,
    },
  ],
  gallery: [],
  assistant: { clientExamples: ["Когда ближайшее окно?", "Сколько стоит химчистка?", "Как найти студию?"] },
  pwa: { shortName: "__NAME__".slice(0, 12), icon: "logo.png" },
});
