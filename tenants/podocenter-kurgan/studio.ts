/** Образец по данным публичной группы ВК (https://vk.com/podocenter_kurgan). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "podocenter-kurgan",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "Центр подологии Ольги Ульяновой",
  "shortName": "Центр подологии",
  "tagline": "Подология: аппаратный педикюр, проблемная стопа, курсы",
  "description": "Центр подологии Ульяновой Ольги: аппаратный и препаратный педикюр, коррекция вросших ногтей, работа с диабетической стопой, протезирование ногтевой пластины, ортозы. Выезд подолога на дом. Работаем по немецким стандартам, проводим курсы.",
  "city": "Курган",
  "address": "ул. Свердлова, 5",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 951 267-65-33",
    "phoneE164": "+79512676533",
    "vk": "https://vk.com/podocenter_kurgan",
    "vkMessage": "https://vk.me/podocenter_kurgan"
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
      "primary": "#0F766E",
      "primaryHover": "#0B5F58",
      "onPrimary": "#FFFFFF",
      "accent": "#0F766E"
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
      "title": "Немецкие стандарты",
      "text": "Центр работает по немецким стандартам подологии."
    },
    {
      "title": "Выезд на дом",
      "text": "Подолог может приехать домой."
    },
    {
      "title": "Консультация бесплатно",
      "text": "Первичная консультация подолога без оплаты."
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
        "close": "19:00"
      },
      "tue": {
        "open": "10:00",
        "close": "19:00"
      },
      "wed": {
        "open": "10:00",
        "close": "19:00"
      },
      "thu": {
        "open": "10:00",
        "close": "19:00"
      },
      "fri": {
        "open": "10:00",
        "close": "19:00"
      },
      "sat": {
        "open": "10:00",
        "close": "19:00"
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
    }
  ],
  "services": [
    {
      "id": "konsultaciya",
      "name": "Консультация подолога",
      "category": "Консультации",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 30
    },
    {
      "id": "pedikyur",
      "name": "Аппаратный и препаратный педикюр",
      "category": "Педикюр",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "manikyur",
      "name": "Маникюр",
      "category": "Маникюр",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "vrosshiy",
      "name": "Коррекция вросших и деформированных ногтей",
      "category": "Подология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "diabet",
      "name": "Работа с диабетической стопой",
      "category": "Подология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "ortoz",
      "name": "Силиконовые ортозы и корректирующие системы",
      "category": "Подология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    }
  ],
  "gallery": [],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Есть ли выезд на дом?",
      "Как найти центр?"
    ]
  },
  "pwa": {
    "shortName": "Центр подоло",
    "icon": "logo.png"
  }
});
