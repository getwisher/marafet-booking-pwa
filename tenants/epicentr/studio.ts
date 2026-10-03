/** Образец по данным публичной группы ВК (https://vk.com/epicentrrussia). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "epicentr",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "Студии работают в нескольких городах (Пермь, Березники, Соликамск, Миасс) — здесь показан адрес в Березниках. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "ЭПИцентр",
  "shortName": "ЭПИцентр",
  "tagline": "Студии красоты: эпиляция, RF-лифтинг, LPG-массаж",
  "description": "Сеть студий красоты в Прикамье и на Урале. Эпиляция, кавитация, вакуум + RF, RF-лифтинг тела и лица, LPG-массаж. Подарок на первый абонемент — 500 ₽.",
  "city": "Березники",
  "address": "ул. Деменева, 13",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 902 805-29-68",
    "phoneE164": "+79028052968",
    "vk": "https://vk.com/epicentrrussia",
    "vkMessage": "https://vk.me/epicentrrussia"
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
      "primary": "#5E7B4E",
      "primaryHover": "#506942",
      "onPrimary": "#FFFFFF",
      "accent": "#506942"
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
      "title": "Несколько городов",
      "text": "Студии в Перми, Березниках, Соликамске и Миассе."
    },
    {
      "title": "Подарок на абонемент",
      "text": "Первый абонемент — со скидкой 500 ₽, напишите 500 в сообщения группы."
    },
    {
      "title": "Аппаратные технологии",
      "text": "Кавитация, вакуум + RF, RF-лифтинг, LPG-массаж."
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
      "sun": {
        "open": "09:00",
        "close": "20:00"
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
      "id": "indiba",
      "name": "Индиба",
      "category": "Аппаратные процедуры",
      "description": "",
      "price": {
        "amount": 2900,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "led",
      "name": "LED-терапия",
      "category": "Аппаратные процедуры",
      "description": "",
      "price": {
        "amount": 1300,
        "from": true
      },
      "durationMinutes": 30
    },
    {
      "id": "rf-lifting",
      "name": "Микроигольчатый РФ-лифтинг",
      "category": "Лифтинг",
      "description": "",
      "price": {
        "amount": 7300,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "epilyaciya",
      "name": "Эпиляция",
      "category": "Эпиляция",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 45
    },
    {
      "id": "kavitaciya",
      "name": "Кавитация",
      "category": "Тело",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 45
    },
    {
      "id": "vakuum-rf",
      "name": "Вакуум + RF",
      "category": "Тело",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "lpg",
      "name": "LPG-массаж",
      "category": "Тело",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 45
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы ЭПИцентр"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы ЭПИцентр"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы ЭПИцентр"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы ЭПИцентр"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит Индиба?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "ЭПИцентр",
    "icon": "logo.png"
  }
});
