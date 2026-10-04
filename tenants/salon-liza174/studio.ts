/** Образец по данным публичной группы ВК (https://vk.com/salonliza174). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "salon-liza174",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Список услуг и цены в группе не найдены. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Салон красоты Лиза",
  "shortName": "Салон Лиза",
  "tagline": "Салон красоты Liza: стрижки, ботокс для волос и другие услуги",
  "description": "Салон красоты «Лиза» в Челябинске. Сейчас акция: стрижка и холодный ботокс в подарок. Запись по телефону или в ВКонтакте.",
  "city": "Челябинск",
  "address": "ул. Братьев Кашириных, 104",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 951 472-18-88",
    "phoneE164": "+79514721888",
    "vk": "https://vk.com/salonliza174",
    "vkMessage": "https://vk.me/salonliza174"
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
      "primary": "#7B2A8B",
      "primaryHover": "#692476",
      "onPrimary": "#FFFFFF",
      "accent": "#692476"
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
      "title": "Акция",
      "text": "Стрижка и холодный ботокс в подарок."
    },
    {
      "title": "Запись удобно",
      "text": "По телефону или в личных сообщениях ВКонтакте."
    },
    {
      "title": "Уютный интерьер",
      "text": "Современный салон в Челябинске."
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
      "sun": null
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
      "name": "Стрижка",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "botoks",
      "name": "Холодный ботокс для волос",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "okrashivanie",
      "name": "Окрашивание волос",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "manikyur",
      "name": "Маникюр",
      "category": "Ногти",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Салон красоты Лиза"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Салон красоты Лиза"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Салон красоты Лиза"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Салон красоты Лиза"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Что за акция?",
      "Как найти салон?"
    ]
  },
  "pwa": {
    "shortName": "Салон Лиза",
    "icon": "logo.png"
  }
});
