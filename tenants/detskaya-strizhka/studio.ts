/** Образец по данным публичной группы ВК (https://vk.com/detskaya_strizhka_chelyabinsk). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "detskaya-strizhka",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Детская парикмахерская «Гараж»",
  "shortName": "Детский «Гараж»",
  "tagline": "Детская парикмахерская: бережные стрижки для девочек и мальчиков",
  "description": "Детская парикмахерская «Гараж» (Ньютон) в Челябинске. Стрижём бережно девочек и мальчиков любого возраста. Задача — чтобы довольны были и дети, и родители. Игрушки и машинки в зале.",
  "city": "Челябинск",
  "address": "ул. Академика Макеева, 26",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 908 578-49-99",
    "phoneE164": "+79085784999",
    "vk": "https://vk.com/detskaya_strizhka_chelyabinsk",
    "vkMessage": "https://vk.me/detskaya_strizhka_chelyabinsk"
  },
  "brand": {
    "scheme": "light",
    "colors": {
      "bg": "#FBF7F4",
      "surface": "#FFFFFF",
      "surfaceRaised": "#F3EBE5",
      "border": "#E4D8CF",
      "text": "#2A2024",
      "textMuted": "#6B5C62",
      "primary": "#F2B705",
      "primaryHover": "#F4C432",
      "onPrimary": "#16130A",
      "accent": "#CE9C04"
    },
    "glassTint": "rgba(251, 247, 244, 0.82)",
    "fonts": {
      "heading": "Manrope",
      "body": "Manrope"
    },
    "radius": 12,
    "logo": "logo.png",
    "heroPhoto": "photos/hero.jpg"
  },
  "infoCards": [
    {
      "title": "Для детей любого возраста",
      "text": "Бережные стрижки для девочек и мальчиков."
    },
    {
      "title": "Игровая атмосфера",
      "text": "Игрушки и машинки: дети не скучают, а папы часто теряются вместе с ними."
    },
    {
      "title": "Довольны все",
      "text": "Результатом и процессом довольны и дети, и родители."
    }
  ],
  "booking": {
    "slotStepMinutes": 30,
    "bufferMinutes": 30,
    "minLeadMinutes": 60,
    "horizonDays": 30,
    "cancelUntilHours": 3,
    "rules": []
  },
  "schedule": {
    "week": {
      "mon": {
        "open": "10:00",
        "close": "20:00"
      },
      "tue": {
        "open": "10:00",
        "close": "20:00"
      },
      "wed": {
        "open": "10:00",
        "close": "20:00"
      },
      "thu": {
        "open": "10:00",
        "close": "20:00"
      },
      "fri": {
        "open": "10:00",
        "close": "20:00"
      },
      "sat": {
        "open": "10:00",
        "close": "20:00"
      },
      "sun": {
        "open": "10:00",
        "close": "20:00"
      }
    },
    "closedDates": []
  },
  "boxes": [
    {
      "id": "box-1",
      "name": "Мастер 1"
    },
    {
      "id": "box-2",
      "name": "Мастер 2"
    },
    {
      "id": "box-3",
      "name": "Мастер 3"
    }
  ],
  "services": [
    {
      "id": "strizhka",
      "name": "Стрижка одной длины (под одну насадку)",
      "category": "Стрижки",
      "description": "",
      "price": {
        "amount": 550,
        "from": false
      },
      "durationMinutes": 30
    },
    {
      "id": "okrashivanie",
      "name": "Цветное окрашивание",
      "category": "Окрашивание",
      "description": "",
      "price": {
        "amount": 1500,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "himzavivka",
      "name": "Химическая завивка",
      "category": "Завивка",
      "description": "",
      "price": {
        "amount": 3000,
        "from": true
      },
      "durationMinutes": 150
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Детская парикмахерская «Гараж»"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Детская парикмахерская «Гараж»"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Детская парикмахерская «Гараж»"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Детская парикмахерская «Гараж»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит стрижка?",
      "Как найти парикмахерскую?"
    ]
  },
  "pwa": {
    "shortName": "Детский «Гар",
    "icon": "logo.png"
  }
});
