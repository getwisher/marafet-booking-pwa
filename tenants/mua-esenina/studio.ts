/** Образец по данным публичной группы ВК (https://vk.com/mua_chelyabinsk). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "mua-esenina",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "Телефон не найден в группе — стоит заглушка. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "Мария Есенина — визажист",
  "shortName": "Мария Есенина",
  "tagline": "Макияж, прически, оформление бровей и ресниц",
  "description": "Макияж любой сложности, прически, локоны и укладки на мероприятия, оформление и окрашивание бровей, ламинирование, ботокс и вельвет ресниц и бровей. Проводит обучения.",
  "city": "Челябинск",
  "address": "Комсомольский проспект, 107а",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 900 000-00-00",
    "phoneE164": "+79000000000",
    "vk": "https://vk.com/mua_chelyabinsk",
    "vkMessage": "https://vk.me/mua_chelyabinsk"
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
      "primary": "#B0446C",
      "primaryHover": "#963A5B",
      "onPrimary": "#FFFFFF",
      "accent": "#B0446C"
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
      "title": "Макияж любой сложности",
      "text": "Вечерний, свадебный и повседневный макияж."
    },
    {
      "title": "Прически и укладки",
      "text": "Локоны и укладки на мероприятия."
    },
    {
      "title": "Брови и ресницы",
      "text": "Оформление, окрашивание, ламинирование и вельвет."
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
    }
  ],
  "services": [
    {
      "id": "makiyazh-pricheska",
      "name": "Макияж + локоны/прическа",
      "category": "Образ",
      "description": "",
      "price": {
        "amount": 5000,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "makiyazh",
      "name": "Макияж",
      "category": "Образ",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "brovi",
      "name": "Оформление и окрашивание бровей",
      "category": "Брови",
      "description": "Щипание воском.",
      "price": {
        "amount": 1500,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "laminirovanie",
      "name": "Ламинирование, ботокс, вельвет ресниц и бровей",
      "category": "Брови и ресницы",
      "description": "",
      "price": {
        "amount": 2200,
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
      "alt": "Фото из группы Мария Есенина — визажист"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Мария Есенина — визажист"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Мария Есенина — визажист"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Мария Есенина — визажист"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит макияж с причёской?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "Мария Есенин",
    "icon": "logo.png"
  }
});
