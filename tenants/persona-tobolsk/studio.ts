/** Образец по данным публичной группы ВК (https://vk.com/persona_matrix). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "persona-tobolsk",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "Список услуг в группе не опубликован — услуги и цены типовые. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "Персона — салон красоты",
  "shortName": "Персона",
  "tagline": "Салон красоты в Тобольске, более 20 лет на рынке",
  "description": "Салон красоты «Персона» более 20 лет работает на рынке Тобольска. Профессионалы высокого класса, предварительная консультация, сезонные акции и скидки, абонементы к косметологу и подарочные сертификаты.",
  "city": "Тобольск",
  "address": "4-й микрорайон, 2",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 952 673-06-30",
    "phoneE164": "+79526730630",
    "vk": "https://vk.com/persona_matrix",
    "vkMessage": "https://vk.me/persona_matrix"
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
      "primary": "#6B4A3A",
      "primaryHover": "#5B3F31",
      "onPrimary": "#FFFFFF",
      "accent": "#5B3F31"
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
      "title": "Более 20 лет",
      "text": "Салон работает на рынке города больше двадцати лет."
    },
    {
      "title": "Консультация",
      "text": "Предварительная консультация перед процедурой."
    },
    {
      "title": "Акции и сертификаты",
      "text": "Сезонные акции, абонементы к косметологу и подарочные сертификаты."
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
        "close": "21:00"
      },
      "tue": {
        "open": "10:00",
        "close": "21:00"
      },
      "wed": {
        "open": "10:00",
        "close": "21:00"
      },
      "thu": {
        "open": "10:00",
        "close": "21:00"
      },
      "fri": {
        "open": "10:00",
        "close": "21:00"
      },
      "sat": {
        "open": "10:00",
        "close": "21:00"
      },
      "sun": {
        "open": "10:00",
        "close": "21:00"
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
      "id": "konsultaciya",
      "name": "Консультация специалиста",
      "category": "Консультации",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 30
    },
    {
      "id": "kosmetolog",
      "name": "Косметология",
      "category": "Косметология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "parikmaher",
      "name": "Парикмахерские услуги",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "nogti",
      "name": "Маникюр и педикюр",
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
      "alt": "Фото из группы Персона — салон красоты"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Персона — салон красоты"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Персона — салон красоты"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Персона — салон красоты"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Есть ли подарочные сертификаты?",
      "Как найти салон?"
    ]
  },
  "pwa": {
    "shortName": "Персона",
    "icon": "logo.png"
  }
});
