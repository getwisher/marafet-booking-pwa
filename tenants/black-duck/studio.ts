/** Образец по данным публичной группы ВК (https://vk.com/blackduckdetailing). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "black-duck",
  "status": "sample",
  "sampleNote": "График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "Black Duck Detailing",
  "shortName": "Black Duck",
  "tagline": "Детейлинг-центр: мойка, химчистка, плёнки, керамика",
  "description": "Комплекс услуг по изменению внешнего вида и уходу за автомобилем: оклейка виниловыми и антигравийными плёнками, тонировка стёкол и оптики, полировка, химчистка салона, реставрация кожи, керамическое покрытие, предпродажная подготовка.",
  "city": "Челябинск",
  "address": "ул. Артиллерийская, 117/10",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 912 305-00-15",
    "phoneE164": "+79123050015",
    "vk": "https://vk.com/blackduckdetailing",
    "vkMessage": "https://vk.me/blackduckdetailing"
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
      "primary": "#D9C21E",
      "primaryHover": "#E0CD47",
      "onPrimary": "#16130A",
      "accent": "#ECE18F"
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
      "title": "Консультация специалистов",
      "text": "Квалифицированная консультация и объективные рекомендации по вашему автомобилю."
    },
    {
      "title": "Большой опыт",
      "text": "Специалисты с огромным опытом советуют именно то, что нужно автомобилю."
    },
    {
      "title": "Комплекс услуг",
      "text": "От мойки и химчистки до плёнок и керамики в одном месте."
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
        "close": "20:00"
      },
      "tue": {
        "open": "09:00",
        "close": "20:00"
      },
      "wed": {
        "open": "09:00",
        "close": "20:00"
      },
      "thu": {
        "open": "09:00",
        "close": "20:00"
      },
      "fri": {
        "open": "09:00",
        "close": "20:00"
      },
      "sat": {
        "open": "09:00",
        "close": "20:00"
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
      "id": "moyka",
      "name": "Детейлинг мойка",
      "category": "Мойка",
      "description": "",
      "price": {
        "amount": 4500,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "pdr",
      "name": "Удаление вмятин без покраски (PDR)",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 2000,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "himchistka",
      "name": "Химчистка салона",
      "category": "Салон",
      "description": "Комплексная химчистка салона.",
      "price": {
        "amount": 18000,
        "from": true
      },
      "durationMinutes": 480,
      "multiDay": true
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
      "id": "keramika",
      "name": "Керамическое покрытие",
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
      "description": "Защита от сколов и царапин.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "vinil",
      "name": "Оклейка виниловыми плёнками",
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
      "id": "tonirovka",
      "name": "Тонирование стёкол и оптики",
      "category": "Стёкла и оптика",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 150
    },
    {
      "id": "kozha",
      "name": "Реставрация кожи салона и рулей",
      "category": "Салон",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 300
    },
    {
      "id": "predprodazha",
      "name": "Предпродажная подготовка",
      "category": "Комплексы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 480
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Black Duck Detailing"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Black Duck Detailing"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Black Duck Detailing"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Black Duck Detailing"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит химчистка?",
      "Как найти центр?"
    ]
  },
  "pwa": {
    "shortName": "Black Duck",
    "icon": "logo.png"
  }
});
