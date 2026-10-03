/** Образец по данным публичной группы ВК (https://vk.com/kk_api). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "api-chelyabinsk",
  "status": "sample",
  "sampleNote": "График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "Клуб Красоты АПИ",
  "shortName": "Клуб красоты АПИ",
  "tagline": "Косметология, массаж, маникюр и аппаратные процедуры",
  "description": "Косметологический центр с медицинской лицензией, работаем с 1999 года. Аппаратные технологии, инъекционные процедуры, пилинги, процедуры по лицу и телу, ногтевой сервис, перманентный макияж. Бесплатная гостевая парковка.",
  "city": "Челябинск",
  "address": "ул. Васенко, 4а",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 906 868-24-33",
    "phoneE164": "+79068682433",
    "vk": "https://vk.com/kk_api",
    "vkMessage": "https://vk.me/kk_api"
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
      "primary": "#8A3B5C",
      "primaryHover": "#732F4C",
      "onPrimary": "#FFFFFF",
      "accent": "#8A3B5C"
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
      "title": "С 1999 года",
      "text": "Более 20 лет заботимся о красоте клиентов, у центра есть медицинская лицензия."
    },
    {
      "title": "Консультация",
      "text": "Консультация 950 ₽, при записи на процедуру — бесплатно."
    },
    {
      "title": "Кэшбэк",
      "text": "С процедур начисляется кэшбэк, каждый месяц — новое спецпредложение."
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
      "name": "Консультация косметолога",
      "category": "Консультации",
      "description": "Бесплатно при записи на процедуру.",
      "price": {
        "amount": 950,
        "from": false
      },
      "durationMinutes": 30
    },
    {
      "id": "lico",
      "name": "Процедуры по лицу",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "inekcii",
      "name": "Инъекционные процедуры",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "pilingi",
      "name": "Пилинги",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "apparat",
      "name": "Аппаратные процедуры",
      "category": "Аппаратная косметология",
      "description": "Радиолифтинг, UltraFormer MPT, IPL и лазерная терапия Lumenis M22.",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "telo",
      "name": "Услуги по телу",
      "category": "Тело",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "nogti",
      "name": "Ногтевой сервис",
      "category": "Ногти",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "permanent",
      "name": "Перманентный макияж",
      "category": "Перманентный макияж",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 150
    }
  ],
  "gallery": [],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит консультация?",
      "Как найти центр?"
    ]
  },
  "pwa": {
    "shortName": "Клуб красоты",
    "icon": "logo.png"
  }
});
