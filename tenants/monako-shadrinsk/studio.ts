/** Образец по данным публичной группы ВК (https://vk.com/club135390512). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "monako-shadrinsk",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Список услуг и цены в группе не найдены. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Студия красоты «Монако»",
  "shortName": "Студия «Монако»",
  "tagline": "Студия красоты в Шадринске: СПА для волос и не только",
  "description": "Студия красоты «Монако» в Шадринске: спа-процедуры для волос и другие услуги. Запись по телефонам +7 922 560-12-12 и 8 (35253) 9-01-75.",
  "city": "Шадринск",
  "address": "Советская улица, 75",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 922 560-12-12",
    "phoneE164": "+79225601212",
    "vk": "https://vk.com/club135390512",
    "vkMessage": "https://vk.me/club135390512"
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
      "primary": "#8B1E2D",
      "primaryHover": "#761A26",
      "onPrimary": "#FFFFFF",
      "accent": "#761A26"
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
      "title": "СПА для волос",
      "text": "Спа-процедуры для восстановления и блеска волос."
    },
    {
      "title": "Розыгрыши и акции",
      "text": "В группе регулярно проходят розыгрыши и подарки подписчикам."
    },
    {
      "title": "Два телефона",
      "text": "Запись по мобильному и городскому номерам."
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
      "id": "spa-volosy",
      "name": "СПА-процедуры для волос",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "strizhka",
      "name": "Стрижка",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "okrashivanie",
      "name": "Окрашивание",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 180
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
      "alt": "Фото из группы Студия красоты «Монако»"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Монако»"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Монако»"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Монако»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Что входит в СПА для волос?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "Студия «Мона",
    "icon": "logo.png"
  }
});
