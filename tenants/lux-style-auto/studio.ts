/** Образец по данным публичной группы ВК (https://vk.com/lsauto). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "lux-style-auto",
  "status": "sample",
  "sampleNote": "График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "Lux Style Auto",
  "shortName": "Lux Style Auto",
  "tagline": "Тонировка, защита кузова, шумоизоляция, автостёкла",
  "description": "Автосервис: тонирование и бронирование стёкол и оптики, защита кузова прозрачными плёнками, оклейка крыш виниловой плёнкой, установка автостёкол, шумоизоляция, сигнализации и дополнительное оборудование. Гарантия на все виды работ.",
  "city": "Сургут",
  "address": "ул. Быстринская, 17ст7",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 904 471-77-74",
    "phoneE164": "+79044717774",
    "vk": "https://vk.com/lsauto",
    "vkMessage": "https://vk.me/lsauto"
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
      "primary": "#A99605",
      "primaryHover": "#B8A932",
      "onPrimary": "#16130A",
      "accent": "#D4CB82"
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
      "title": "Гарантия на работы",
      "text": "Даём гарантию на все виды работ."
    },
    {
      "title": "Оригинальные материалы",
      "text": "Только качественные инструменты и расходные материалы известных брендов."
    },
    {
      "title": "Бесплатные консультации",
      "text": "Квалифицированные специалисты подскажут, что нужно именно вашему автомобилю."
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
      "id": "tonirovka",
      "name": "Тонирование автомобиля",
      "category": "Стёкла",
      "description": "Съёмная тонировка, атермальные плёнки, тонировка по ГОСТу.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 150
    },
    {
      "id": "optika",
      "name": "Тонирование и бронирование оптики",
      "category": "Оптика",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "bronirovanie",
      "name": "Бронирование стёкол",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "plenka",
      "name": "Защита кузова прозрачной плёнкой",
      "category": "Кузов",
      "description": "Защита от сколов и царапин.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "krysha",
      "name": "Декоративная оклейка крыши",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "lobovoe",
      "name": "Защита лобового стекла от сколов",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "stekla",
      "name": "Установка автостёкол, ремонт сколов",
      "category": "Стёкла",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "shum",
      "name": "Шумоизоляция",
      "category": "Салон",
      "description": "Частичная или полная.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "signal",
      "name": "Автосигнализации и доп. оборудование",
      "category": "Электрика",
      "description": "Подогрев двигателя, парктроники, камеры заднего вида.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 180
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Lux Style Auto"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Lux Style Auto"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Lux Style Auto"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Lux Style Auto"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит тонировка?",
      "Как найти сервис?"
    ]
  },
  "pwa": {
    "shortName": "Lux Style Au",
    "icon": "logo.png"
  }
});
