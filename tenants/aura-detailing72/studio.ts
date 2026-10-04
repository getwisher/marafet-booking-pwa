/** Образец по данным публичной группы ВК (https://vk.com/aura_detailing72). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "aura-detailing72",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Работаем ежедневно 10:00–20:00 по записи (по данным группы). График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "АУРА детейлинг Тюмень",
  "shortName": "АУРА детейлинг",
  "tagline": "Оклейка фар и защита кузова плёнками, антихром, полировка",
  "description": "Детейлинг-студия в Тюмени: оклейка фар и фонарей затемняющей плёнкой, защита фар и зон риска полиуретановой плёнкой, антихром, полировка, химчистка салона, тонировка. Запись по предварительной договорённости.",
  "city": "Тюмень",
  "address": "ул. Дружбы, 128 к1 стр26",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 950 489-39-99",
    "phoneE164": "+79504893999",
    "vk": "https://vk.com/aura_detailing72",
    "vkMessage": "https://vk.me/aura_detailing72"
  },
  "brand": {
    "scheme": "dark",
    "colors": {
      "bg": "#121315",
      "surface": "#1C1E21",
      "surfaceRaised": "#282B2F",
      "border": "#3A3E43",
      "text": "#F2EEE6",
      "textMuted": "#B4B0A8",
      "primary": "#7F8FB5",
      "primaryHover": "#96A3C2",
      "onPrimary": "#16130A",
      "accent": "#BFC7DA"
    },
    "glassTint": "rgba(18, 19, 21, 0.78)",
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
      "title": "Осенняя акция",
      "text": "Новая акция на приятных ценах, количество мест ограничено — уточняйте при записи."
    },
    {
      "title": "Только по записи",
      "text": "Работаем ежедневно с 10:00 до 20:00 по предварительной записи."
    },
    {
      "title": "Антихром и защита",
      "text": "Антихром шильдиков и накладок, защита фар и зон риска полиуретановой плёнкой."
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
      "name": "Бокс 1"
    },
    {
      "id": "box-2",
      "name": "Бокс 2"
    }
  ],
  "services": [
    {
      "id": "fary-plenka",
      "name": "Оклейка фар и фонарей затемняющей плёнкой",
      "category": "Оптика",
      "description": "",
      "price": {
        "amount": 4500,
        "from": true
      },
      "durationMinutes": 150
    },
    {
      "id": "fary-poliuretan",
      "name": "Защита фар полиуретановой плёнкой",
      "category": "Оптика",
      "description": "",
      "price": {
        "amount": 4000,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "zony-riska",
      "name": "Защита зон риска полиуретановой плёнкой",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 20000,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "antihrom",
      "name": "Антихром (шильдики и накладки)",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "polirovka",
      "name": "Полировка кузова",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 600,
      "multiDay": true
    },
    {
      "id": "himchistka",
      "name": "Химчистка салона",
      "category": "Салон",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 420
    },
    {
      "id": "tonirovka",
      "name": "Тонировка",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 0,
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
      "alt": "Фото из группы АУРА детейлинг Тюмень"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы АУРА детейлинг Тюмень"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы АУРА детейлинг Тюмень"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы АУРА детейлинг Тюмень"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит оклейка фар?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "АУРА детейли",
    "icon": "logo.png"
  }
});
