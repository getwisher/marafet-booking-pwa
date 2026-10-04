/** Образец по данным публичной группы ВК (https://vk.com/depodetailing74). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "depo-detailing74",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Открытие в 9:00 по данным группы. График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "Depo Detailing",
  "shortName": "Depo Detailing",
  "tagline": "Детейлинг: полировка, химчистка салона, мото-детейлинг",
  "description": "Детейлинг в Челябинске: полировка кузова и стёкол, химчистка салона с восстановлением и пропиткой кожи, очистка и отделка мотоциклов.",
  "city": "Челябинск",
  "address": "ул. Артиллерийская, 117/2",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 922 015-10-01",
    "phoneE164": "+79220151001",
    "vk": "https://vk.com/depodetailing74",
    "vkMessage": "https://vk.me/depodetailing74"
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
      "primary": "#D32F2F",
      "primaryHover": "#B32828",
      "onPrimary": "#FFFFFF",
      "accent": "#E99797"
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
      "title": "Химчистка салона",
      "text": "Несколько растворов для очистки, восстановления и пропитки, кожа получает матовый блеск."
    },
    {
      "title": "Избавим от запахов",
      "text": "Уберём неприятные запахи в салоне и вернём вид новых элементов."
    },
    {
      "title": "Мото-детейлинг",
      "text": "Чистка и отделка мотоциклов."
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
      "id": "polirovka-kuzova",
      "name": "Полировка кузова",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 13000,
        "from": true
      },
      "durationMinutes": 600,
      "multiDay": true
    },
    {
      "id": "polirovka-stekla",
      "name": "Полировка стекла",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 5000,
        "from": true
      },
      "durationMinutes": 120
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
      "id": "moto",
      "name": "Детейлинг мотоцикла",
      "category": "Мото",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 300
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Depo Detailing"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Depo Detailing"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Depo Detailing"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Depo Detailing"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит полировка кузова?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "Depo Detaili",
    "icon": "logo.png"
  }
});
