/** Образец по данным публичной группы ВК (https://vk.com/polishmgn). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "polishmgn",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Адрес в группе не найден. График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "Полировка авто /AUTOMOTIVE",
  "shortName": "AUTOMOTIVE",
  "tagline": "Полировка кузова, защитные покрытия, бронирование оптики",
  "description": "Студия полировки и защиты автомобилей в Магнитогорске: глянцевая полировка кузова, защитные покрытия, бронирование оптики полиуретаном.",
  "city": "Магнитогорск",
  "address": "Магнитогорск, адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 912 300-01-50",
    "phoneE164": "+79123000150",
    "vk": "https://vk.com/polishmgn",
    "vkMessage": "https://vk.me/polishmgn"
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
      "primary": "#A7D90B",
      "primaryHover": "#B7E037",
      "onPrimary": "#16130A",
      "accent": "#D3EC85"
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
      "title": "Полировка кузова",
      "text": "Глянцевая полировка возвращает блеск и глубину цвета."
    },
    {
      "title": "Защитные покрытия",
      "text": "Защита кузова от царапин, реагентов и выцветания."
    },
    {
      "title": "Бронирование оптики",
      "text": "Защита фар полиуретановой плёнкой от сколов."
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
        "open": "09:00",
        "close": "19:00"
      },
      "tue": {
        "open": "09:00",
        "close": "19:00"
      },
      "wed": {
        "open": "09:00",
        "close": "19:00"
      },
      "thu": {
        "open": "09:00",
        "close": "19:00"
      },
      "fri": {
        "open": "09:00",
        "close": "19:00"
      },
      "sat": {
        "open": "09:00",
        "close": "19:00"
      },
      "sun": null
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
      "id": "polirovka",
      "name": "Глянцевая полировка кузова",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 9000,
        "from": true
      },
      "durationMinutes": 600,
      "multiDay": true
    },
    {
      "id": "zashchita",
      "name": "Защитные покрытия для кузова",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 1500,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "optika",
      "name": "Бронирование оптики полиуретаном",
      "category": "Оптика",
      "description": "",
      "price": {
        "amount": 4500,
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
      "alt": "Фото из группы Полировка авто /AUTOMOTIVE"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Полировка авто /AUTOMOTIVE"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Полировка авто /AUTOMOTIVE"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Полировка авто /AUTOMOTIVE"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит полировка?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "AUTOMOTIVE",
    "icon": "logo.png"
  }
});
