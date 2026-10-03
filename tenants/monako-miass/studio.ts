/** Образец по данным публичной группы ВК (https://vk.com/inmonaco). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "monako-miass",
  "niche": "beauty",
  "status": "sample",
  "sampleNote": "График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "name": "МОНАКО — клиника красоты",
  "shortName": "МОНАКО",
  "tagline": "Перманентный макияж, косметология, брови и ресницы",
  "description": "Клиника красоты в Миассе: интеллектуальный перманентный макияж, удаление татуажа лазером, инъекционная косметология, косметолог, ламинирование ресниц, оформление и окрашивание бровей, макияж. Комплексы услуг в 4–6 рук.",
  "city": "Миасс",
  "address": "пр. Автозаводцев, 54",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 982 340-00-38",
    "phoneE164": "+79823400038",
    "vk": "https://vk.com/inmonaco",
    "vkMessage": "https://vk.me/inmonaco"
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
      "primary": "#7A6A5A",
      "primaryHover": "#685A4D",
      "onPrimary": "#FFFFFF",
      "accent": "#685A4D"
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
      "title": "Интеллектуальный перманент",
      "text": "Перманентный макияж, который не краснеет и не синеет."
    },
    {
      "title": "Программы для лица",
      "text": "Программы для идеального лица и комплексы услуг в 4–6 рук."
    },
    {
      "title": "Лазерное удаление татуажа",
      "text": "Удаляем татуаж лазером."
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
      "id": "permanent",
      "name": "Перманентный макияж",
      "category": "Перманентный макияж",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 150
    },
    {
      "id": "tatuazh",
      "name": "Удаление татуажа лазером",
      "category": "Лазер",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 45
    },
    {
      "id": "kosmetolog",
      "name": "Консультация косметолога",
      "category": "Косметология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 30
    },
    {
      "id": "inekcii",
      "name": "Инъекционная косметология",
      "category": "Косметология",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "resnicy",
      "name": "Ламинирование ресниц",
      "category": "Ресницы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 75
    },
    {
      "id": "brovi",
      "name": "Оформление и окрашивание бровей",
      "category": "Брови",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "makiyazh",
      "name": "Макияж",
      "category": "Макияж",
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
      "alt": "Фото из группы МОНАКО — клиника красоты"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы МОНАКО — клиника красоты"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы МОНАКО — клиника красоты"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы МОНАКО — клиника красоты"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Есть ли удаление татуажа?",
      "Как найти клинику?"
    ]
  },
  "pwa": {
    "shortName": "МОНАКО",
    "icon": "logo.png"
  }
});
