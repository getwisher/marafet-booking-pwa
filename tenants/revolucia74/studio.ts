/** Образец по данным публичной группы ВК (https://vk.com/revolucia74). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "revolucia74",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "Революция — окрашивание волос",
  "shortName": "Революция",
  "tagline": "Окрашивание волос, биозавивка, кератин и ботокс",
  "description": "Салон окрашивания и ухода за волосами в Челябинске. Окрашивание, биозавивка прикорневого объёма, ботокс, кератин и нанопластика, комбо-комплексы.",
  "city": "Челябинск",
  "address": "ул. Каслинская, 36А",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 982 301-52-46",
    "phoneE164": "+79823015246",
    "vk": "https://vk.com/revolucia74",
    "vkMessage": "https://vk.me/revolucia74",
    "telegram": "https://t.me/+51SOfexLtgg4NDVi"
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
      "primary": "#A23B8F",
      "primaryHover": "#8A327A",
      "onPrimary": "#FFFFFF",
      "accent": "#8A327A"
    },
    "glassTint": "rgba(251, 247, 244, 0.82)",
    "fonts": {
      "heading": "Manrope",
      "body": "Manrope"
    },
    "radius": 8,
    "logo": "logo.png",
    "heroPhoto": "photos/hero.jpg"
  },
  "infoCards": [
    {
      "title": "Подтверждённый бизнес",
      "text": "Сообщество салона подтверждено ВКонтакте."
    },
    {
      "title": "Комбо-комплексы",
      "text": "Комплексы услуг выгоднее, чем по отдельности."
    },
    {
      "title": "Уход и восстановление",
      "text": "Ботокс, кератин и нанопластика для волос."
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
      "id": "okrashivanie",
      "name": "Окрашивание волос",
      "category": "Окрашивание",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "biozavivka",
      "name": "Биозавивка прикорневого объёма, долговременная укладка",
      "category": "Укладка",
      "description": "",
      "price": {
        "amount": 10980,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "botoks",
      "name": "Ботокс / кератин / нанопластика",
      "category": "Уход",
      "description": "",
      "price": {
        "amount": 1750,
        "from": true
      },
      "durationMinutes": 150
    },
    {
      "id": "kombo",
      "name": "Комбо-комплексы",
      "category": "Комплексы",
      "description": "",
      "price": {
        "amount": 1350,
        "from": true
      },
      "durationMinutes": 240
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Революция — окрашивание волос"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Революция — окрашивание волос"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит ботокс?",
      "Как найти салон?"
    ]
  },
  "pwa": {
    "shortName": "Революция",
    "icon": "logo.png"
  }
});
