/** Образец по данным публичной группы ВК (https://vk.com/praimtime). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "praimtime",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. В группе не нашлись город, адрес и телефон — стоят заглушки. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Студия красоты «Прайм-Тайм»",
  "shortName": "Прайм-Тайм",
  "tagline": "Причёски, укладки, плетение кос, ресницы",
  "description": "Студия красоты «Прайм-Тайм»: причёски, укладки, плетение кос, velvet, botox и ламинирование ресниц.",
  "city": "Уточняется",
  "address": "Адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 900 000-00-00",
    "phoneE164": "+79000000000",
    "vk": "https://vk.com/praimtime",
    "vkMessage": "https://vk.me/praimtime"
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
      "primary": "#3A3A3A",
      "primaryHover": "#313131",
      "onPrimary": "#FFFFFF",
      "accent": "#313131"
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
      "title": "Причёски и укладки",
      "text": "Причёски, укладки и плетение кос на любой случай."
    },
    {
      "title": "Ресницы",
      "text": "Velvet, botox и ламинирование ресниц."
    },
    {
      "title": "Запись онлайн",
      "text": "Выберите услугу и время без звонков."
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
    }
  ],
  "services": [
    {
      "id": "pricheski",
      "name": "Причёски и укладки",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "kosy",
      "name": "Плетение кос",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "resnicy",
      "name": "Ламинирование, botox, velvet ресниц",
      "category": "Ресницы",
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
      "alt": "Фото из группы Студия красоты «Прайм-Тайм»"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Прайм-Тайм»"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Прайм-Тайм»"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Прайм-Тайм»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит укладка?",
      "Где находится студия?"
    ]
  },
  "pwa": {
    "shortName": "Прайм-Тайм",
    "icon": "logo.png"
  }
});
