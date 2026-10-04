/** Образец по данным публичной группы ВК (https://vk.com/spa_beliyslon). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "spa-beliy-slon",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Цены СПА-программ по данным группы. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "СПА-салон «Белый Слон»",
  "shortName": "Белый Слон",
  "tagline": "Массаж и СПА-программы, кедровая фитобочка",
  "description": "СПА-салон «Белый Слон» в Магнитогорске: массаж, СПА-программы, кедровая фитобочка для одного и двух клиентов одновременно, солярий.",
  "city": "Магнитогорск",
  "address": "ул. Куйбышева, 22 / ул. Калинина, 8",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 982 105-54-19",
    "phoneE164": "+79821055419",
    "vk": "https://vk.com/spa_beliyslon",
    "vkMessage": "https://vk.me/spa_beliyslon"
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
      "primary": "#7A5A3A",
      "primaryHover": "#684D31",
      "onPrimary": "#FFFFFF",
      "accent": "#684D31"
    },
    "glassTint": "rgba(251, 247, 244, 0.82)",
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
      "title": "СПА-программы",
      "text": "Готовые программы на любой вкус: от релакса до омоложения."
    },
    {
      "title": "Кедровая фитобочка",
      "text": "Для одного и для двоих одновременно."
    },
    {
      "title": "Солярий",
      "text": "Солярий в салоне."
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
      "id": "siberskoe",
      "name": "СПА-программа «Сибирское здоровье»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 5650,
        "from": false
      },
      "durationMinutes": 150
    },
    {
      "id": "arbuz",
      "name": "СПА-программа «Арбузный фреш»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 5850,
        "from": false
      },
      "durationMinutes": 150
    },
    {
      "id": "mama",
      "name": "СПА-программа «Для любимой МАМЫ»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 6650,
        "from": false
      },
      "durationMinutes": 150
    },
    {
      "id": "baunti",
      "name": "СПА-программа «Баунти — райское наслаждение»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 6600,
        "from": false
      },
      "durationMinutes": 150
    },
    {
      "id": "relax",
      "name": "СПА-программа «Тотал РЕЛАКС»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 7200,
        "from": false
      },
      "durationMinutes": 180
    },
    {
      "id": "sultan",
      "name": "СПА-программа «Султан Сулейман»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 7200,
        "from": false
      },
      "durationMinutes": 180
    },
    {
      "id": "vedmy",
      "name": "СПА-программа «Ведьмы не стареют»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 7250,
        "from": false
      },
      "durationMinutes": 180
    },
    {
      "id": "inyan",
      "name": "СПА-программа «Инь-Ян»",
      "category": "СПА-программы",
      "description": "",
      "price": {
        "amount": 8000,
        "from": false
      },
      "durationMinutes": 180
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы СПА-салон «Белый Слон»"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы СПА-салон «Белый Слон»"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы СПА-салон «Белый Слон»"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы СПА-салон «Белый Слон»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит СПА-программа?",
      "Как найти салон?"
    ]
  },
  "pwa": {
    "shortName": "Белый Слон",
    "icon": "logo.png"
  }
});
