/** Образец по данным публичной группы ВК (https://vk.com/mcarnt). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "mastercar-nt",
  "status": "sample",
  "sampleNote": "График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "MASTERCAR DETAILING",
  "shortName": "MASTERCAR",
  "tagline": "Детейлинг, удаление вмятин без покраски, химчистка",
  "description": "Любим автомобили и знаем, как правильно за ними ухаживать. Удаление вмятин без покраски, полировка и защита кузова, химчистка и восстановление кожи, ремонт автостёкол, шумоизоляция.",
  "city": "Нижний Тагил",
  "address": "Уральский проспект, 71",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 953 000-01-06",
    "phoneE164": "+79530000106",
    "vk": "https://vk.com/mcarnt",
    "vkMessage": "https://vk.me/mcarnt"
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
      "primary": "#C2410C",
      "primaryHover": "#A8380A",
      "onPrimary": "#FFFFFF",
      "accent": "#F6C6A5"
    },
    "glassTint": "rgba(18, 19, 21, 0.78)",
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
      "title": "Два адреса",
      "text": "Принимаем в Нижнем Тагиле на двух площадках — уточняйте адрес при записи."
    },
    {
      "title": "Работы без покраски",
      "text": "Удаление вмятин без покраски сохраняет заводское покрытие кузова."
    },
    {
      "title": "Для разных марок",
      "text": "Работаем с автомобилями разных классов — от Chery до BMW и Maserati."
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
      "id": "pdr",
      "name": "Удаление вмятин без покраски",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "polirovka",
      "name": "Полировка и защита кузова",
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
      "id": "keramika",
      "name": "Защита кузова керамикой",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "plenka",
      "name": "Антигравийная плёнка",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "fary",
      "name": "Полировка и защита фар",
      "category": "Оптика",
      "description": "",
      "price": {
        "amount": 0,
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
      "id": "kozha",
      "name": "Премиум химчистка кожи",
      "category": "Салон",
      "description": "Система восстановления кожи FABRION.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 300
    },
    {
      "id": "stekla",
      "name": "Ремонт автостёкол",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "shum",
      "name": "Шумоизоляция",
      "category": "Салон",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы MASTERCAR DETAILING"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы MASTERCAR DETAILING"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы MASTERCAR DETAILING"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы MASTERCAR DETAILING"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит химчистка?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "MASTERCAR",
    "icon": "logo.png"
  }
});
