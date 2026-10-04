/** Образец по данным публичной группы ВК (https://vk.com/brusnika__studio). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "brusnika-studio",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Город и адрес в группе не найдены. Цены по данным группы, возможны акции. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Центр косметологии «Брусника»",
  "shortName": "Брусника",
  "tagline": "Косметология и лазерная эпиляция",
  "description": "Центр косметологии и лазерной эпиляции «Брусника»: аппаратные процедуры, массаж лица, биоревитализация, RF-лифтинг, абонементы и комплексы лазерной эпиляции.",
  "city": "Уточняется",
  "address": "Адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 995 651-78-97",
    "phoneE164": "+79956517897",
    "vk": "https://vk.com/brusnika__studio",
    "vkMessage": "https://vk.me/brusnika__studio"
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
      "primary": "#B4263C",
      "primaryHover": "#992033",
      "onPrimary": "#FFFFFF",
      "accent": "#992033"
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
      "title": "Лазерная эпиляция",
      "text": "Абонементы и комплексы со скидками."
    },
    {
      "title": "Аппаратная косметология",
      "text": "BBI MULA K2, ELOS MODUL PRO, диодное омоложение, RF-лифтинг."
    },
    {
      "title": "Запись без звонков",
      "text": "Выберите процедуру и время онлайн."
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
      "id": "laser-epil",
      "name": "Лазерная эпиляция",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 500,
        "from": true
      },
      "durationMinutes": 45
    },
    {
      "id": "laser-abon",
      "name": "Абонементы на лазерную эпиляцию",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 1440,
        "from": true
      },
      "durationMinutes": 45
    },
    {
      "id": "laser-kompl",
      "name": "Лазерная эпиляция: комплексы",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 1800,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "mula",
      "name": "Процедуры на аппарате BBI MULA K2",
      "category": "Аппаратная косметология",
      "description": "",
      "price": {
        "amount": 1200,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "massazh-lica",
      "name": "Массаж лица",
      "category": "Массаж",
      "description": "",
      "price": {
        "amount": 1500,
        "from": false
      },
      "durationMinutes": 45
    },
    {
      "id": "brash",
      "name": "Биоревитализация BRASH",
      "category": "Инъекции",
      "description": "",
      "price": {
        "amount": 7000,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "elos",
      "name": "ELOS MODUL PRO",
      "category": "Аппаратная косметология",
      "description": "",
      "price": {
        "amount": 3000,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "diod",
      "name": "Диодное омоложение",
      "category": "Аппаратная косметология",
      "description": "",
      "price": {
        "amount": 3000,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "rf",
      "name": "RF-лифтинг",
      "category": "Аппаратная косметология",
      "description": "",
      "price": {
        "amount": 5000,
        "from": false
      },
      "durationMinutes": 60
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Центр косметологии «Брусника»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит лазерная эпиляция?",
      "Где находится центр?"
    ]
  },
  "pwa": {
    "shortName": "Брусника",
    "icon": "logo.png"
  }
});
