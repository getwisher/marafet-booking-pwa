/** Образец по данным публичной группы ВК (https://vk.com/kudrilife). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "kudrilife",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Адрес и цены в группе не найдены. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "КудриЛайф — биозавивка",
  "shortName": "КудриЛайф",
  "tagline": "Биозавивка и химическая завивка, кудри в Тюмени",
  "description": "Студия кудрей «КудриЛайф» в Тюмени: биозавивка и химическая завивка волос. Подберём щадящий способ завивки, подскажем по уходу. Связь через WhatsApp и Telegram.",
  "city": "Тюмень",
  "address": "Тюмень, адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 912 999-51-51",
    "phoneE164": "+79129995151",
    "vk": "https://vk.com/kudrilife",
    "vkMessage": "https://vk.me/kudrilife"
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
      "primary": "#9C5B7A",
      "primaryHover": "#854D68",
      "onPrimary": "#FFFFFF",
      "accent": "#854D68"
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
      "title": "Щадящая биозавивка",
      "text": "В составе нет жёстких компонентов, волосы не нужно состригать."
    },
    {
      "title": "Ответы на вопросы",
      "text": "В группе — подробные ответы про химическую завивку и биозавивку."
    },
    {
      "title": "Связь удобно",
      "text": "Пишите в WhatsApp, Telegram или по телефону."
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
      "id": "konsultaciya",
      "name": "Консультация по завивке",
      "category": "Консультации",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 30
    },
    {
      "id": "biozavivka",
      "name": "Биозавивка",
      "category": "Завивка",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 180
    },
    {
      "id": "himzavivka",
      "name": "Химическая завивка",
      "category": "Завивка",
      "description": "",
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
      "alt": "Фото из группы КудриЛайф — биозавивка"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы КудриЛайф — биозавивка"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы КудриЛайф — биозавивка"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы КудриЛайф — биозавивка"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Чем биозавивка отличается от химической?",
      "Как связаться?"
    ]
  },
  "pwa": {
    "shortName": "КудриЛайф",
    "icon": "logo.png"
  }
});
