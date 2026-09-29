/**
 * МАРАФЕТ_45 — единственный файл настроек студии.
 *
 * Источник фактов: готовый сайт sites/автостилистика/марафет (content/site.ts, DESIGN-SYSTEM.md).
 * Цены — только оттуда. График, бокс и длительности работ — ТИПОВЫЕ (студия их не сообщала),
 * поэтому status: "sample". После подтверждения студией поменять на "ready".
 *
 * Открытые вопросы к студии: график работы, номер для перегона авто, цена выезда к грузовикам, домен.
 *
 * Сверка с VK 2026-09-29 (vk.ru/marafet_45, vk.ru/uslugi-233521083): прайс совпадает со страницей услуг.
 * Часов работы, числа боксов и длительностей в VK нет. Закреплённый пост устарел (шумоизоляция «от 15 000»,
 * мойка двигателя «от 2000») и расходится со страницей услуг — берём страницу услуг.
 * Выездная химчистка грузовиков: «приедем в течение 2 часов, скидка 10% на первый выезд» — цены нет.
 * Перегон авто по России — пост с номером +7 912 526-28-13 (не основной номер студии, не подтверждён).
 * Онлайн-запись DIKIDI (dikidi.net/1943807) не работает: «онлайн-запись не подключена».
 */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  slug: "marafet45",
  status: "sample",
  sampleNote: "График, число боксов и длительность работ типовые — студия их ещё не подтвердила.",
  name: "МАРАФЕТ_45",
  shortName: "Марафет",
  tagline: "Автостилистика: химчистка, тонировка, шумоизоляция",
  description:
    "Химчистка салона, тонировка, шумоизоляция, мойка двигателя паром и полировка в Кургане. Кожу чистим и обрабатываем кондиционером, убираем следы реагентов.",
  city: "Курган",
  address: "ул. Кремлёва, 6б, бокс 2",
  timezone: "Asia/Yekaterinburg",
  contacts: {
    phoneDisplay: "+7 919 584-64-37",
    phoneE164: "+79195846437",
    vk: "https://vk.ru/marafet_45",
    vkMessage: "https://vk.me/marafet_45",
    mapUrl:
      "https://yandex.ru/maps/?text=%D0%9A%D1%83%D1%80%D0%B3%D0%B0%D0%BD%2C%20%D1%83%D0%BB.%20%D0%9A%D1%80%D0%B5%D0%BC%D0%BB%D1%91%D0%B2%D0%B0%2C%206%D0%B1",
  },
  brand: {
    scheme: "dark",
    // DESIGN-SYSTEM.md Марафета. primary затемнён относительно #B43D24, чтобы белая надпись кнопки
    // проходила WCAG AA и при наведении.
    colors: {
      bg: "#121315",
      surface: "#1C1E21",
      surfaceRaised: "#282B2F",
      border: "#3A3E43",
      text: "#F2EEE6",
      textMuted: "#B4B0A8",
      primary: "#B43D24",
      primaryHover: "#A33520",
      onPrimary: "#FFFFFF",
      accent: "#EED9A3",
    },
    glassTint: "rgba(18, 19, 21, 0.78)",
    fonts: {
      heading: "Oswald",
      body: "Manrope",
      href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Oswald:wght@500;600;700&display=swap",
    },
    radius: 4,
    logo: "logo-square.png",
    logoWide: "logo-wordmark.png",
    heroPhoto: "photos/tint-haval-h3.jpg",
  },
  infoCards: [
    { title: "Профессиональная химия", text: "Koch Chemie, Detail, Shine Systems. Кожу чистим и консервируем кондиционером." },
    { title: "Пригоняйте чистым", text: "На тонировку, химчистку и шумоизоляцию машину нужно пригнать помытой." },
    { title: "Плёнка ULTRA VISION", text: "Часто тонируем новые машины прямо из салона. Процент плёнки подберём под задачу." },
  ],
  booking: {
    slotStepMinutes: 30,
    bufferMinutes: 30,
    minLeadMinutes: 60,
    horizonDays: 30,
    cancelUntilHours: 3,
    rules: [
      "На тонировку, химчистку и шумоизоляцию машину пригоняют помытой.",
      "Цены «от» — точную сумму мастер назовёт по машине и степени загрязнения.",
    ],
  },
  // ТИПОВОЙ график (не подтверждён студией): 10:00–20:00 без выходных.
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
  // Адрес «бокс 2» — похоже, студия арендует один бокс.
  boxes: [{ id: "box-2", name: "Бокс 2" }],
  // Цены — с сайта/VK. Длительности — типовые.
  services: [
    {
      id: "himchistka",
      name: "Химчистка салона",
      category: "Химчистка",
      description: "С разбором и без. Потолок, ковролин, сиденья, дверные карты, ремни. Кожа — чистка и кондиционер.",
      price: { amount: 1500, from: true },
      durationMinutes: 300,
    },
    {
      id: "tint-front",
      name: "Тонировка передних боковых",
      category: "Тонировка",
      description: "Плёнка ULTRA VISION.",
      price: { amount: 1700 },
      durationMinutes: 120,
    },
    {
      id: "tint-windshield",
      name: "Тонировка лобового стекла",
      category: "Тонировка",
      description: "Плёнка ULTRA VISION.",
      price: { amount: 2200 },
      durationMinutes: 120,
    },
    {
      id: "tint-rear",
      name: "Тонировка задней полусферы",
      category: "Тонировка",
      description: "Плёнка ULTRA VISION.",
      price: { amount: 5000, from: true },
      durationMinutes: 180,
    },
    {
      id: "tint-strip",
      name: "Полоса на лобовое",
      category: "Тонировка",
      description: "До 15 см; шире — цена уточняется.",
      price: { amount: 800 },
      durationMinutes: 60,
    },
    {
      id: "shumka",
      name: "Шумоизоляция",
      category: "Шумоизоляция",
      description: "Пол, двери, арки, багажник. Стоимость зависит от объёма.",
      price: { amount: 2000, from: true },
      durationMinutes: 480,
      multiDay: true,
    },
    {
      id: "motor",
      name: "Паровая мойка двигателя",
      category: "Мотор и фары",
      description: "Паром убираем въевшуюся грязь, не рискуя электроникой.",
      price: { amount: 2500, to: 3500 },
      durationMinutes: 120,
    },
    {
      id: "fary",
      name: "Полировка фар",
      category: "Мотор и фары",
      description: "Убираем помутнение, царапины и налёт.",
      price: { amount: 2500 },
      durationMinutes: 120,
    },
    {
      id: "polirovka",
      name: "Полировка кузова",
      category: "Кузов",
      description: "Убираем паутинку и возвращаем блеск без перекраски. Машина остаётся в боксе до 2 дней.",
      price: { amount: 10000, from: true },
      durationMinutes: 1200,
      multiDay: true,
    },
    {
      id: "vosk",
      name: "Покрытие кузова твёрдым воском",
      category: "Кузов",
      description: "Покрытие кузова твёрдым воском.",
      price: { amount: 3000, to: 6000 },
      durationMinutes: 180,
    },
    {
      id: "ozon",
      name: "Озонирование салона",
      category: "Химчистка",
      description: "Обеззараживание озоногенератором, без агрессивной химии.",
      price: { amount: 1500 },
      durationMinutes: 60,
    },
    {
      id: "predprodazha",
      name: "Предпродажная подготовка",
      category: "Кузов",
      description: "Готовим машину к продаже. Объём работ обсудим по телефону.",
      price: { amount: 10000, from: true },
      durationMinutes: 600,
      multiDay: true,
    },
    {
      id: "avtoelektrik",
      name: "Автоэлектрик",
      category: "Ещё делаем",
      description: "Запись по телефону.",
      price: { amount: 2000, from: true },
      durationMinutes: 120,
      bookable: false,
    },
    {
      id: "rusifikaciya",
      name: "Русификация авто",
      category: "Ещё делаем",
      description: "Запись по телефону.",
      price: { amount: 10000, to: 50000 },
      durationMinutes: 240,
      bookable: false,
    },
  ],
  gallery: [
    { id: "polish-octavia", photo: "photos/polish-octavia.jpg", caption: "Skoda Octavia · полировка кузова", alt: "Белая Skoda Octavia после полировки кузова" },
    { id: "tint-monjaro", photo: "photos/tint-geely-monjaro.jpg", caption: "Geely Monjaro · тонировка", alt: "Серый Geely Monjaro после тонировки" },
    { id: "wax-cls", photo: "photos/wax-cls.jpg", caption: "Mercedes-Benz CLS · твёрдый воск", alt: "Mercedes-Benz CLS после покрытия твёрдым воском" },
    { id: "chem-civic", photo: "photos/chem-civic-after.jpg", caption: "Honda Civic · химчистка пола с разбором", alt: "Пол салона Honda Civic после химчистки" },
    { id: "cls-leather", photo: "photos/chem-cls-leather.jpg", caption: "Mercedes-Benz CLS · чистка кожи", alt: "Кожаное сиденье Mercedes-Benz CLS после химчистки" },
    { id: "engine-vesta", photo: "photos/engine-vesta-after.jpg", caption: "Lada Vesta Cross · мойка двигателя паром", alt: "Моторный отсек Lada Vesta Cross после мойки паром" },
    { id: "lights-corolla", photo: "photos/lights-corolla-after.jpg", caption: "Toyota Corolla · полировка фар", alt: "Фара Toyota Corolla после полировки" },
    { id: "chem-rav4", photo: "photos/chem-rav4-after.jpg", caption: "Toyota RAV4 · химчистка ковролина", alt: "Ковролин Toyota RAV4 после химчистки" },
    { id: "noise-paladin", photo: "photos/noise-paladin-floor.jpg", caption: "OTING PALADIN · шумоизоляция", alt: "Салон OTING PALADIN с шумоизоляцией пола" },
  ],
  assistant: {
    clientExamples: ["Когда ближайшее окно?", "Сколько стоит полировка?", "Как найти студию?"],
  },
  pwa: { shortName: "Марафет", icon: "logo-square.png" },
});
