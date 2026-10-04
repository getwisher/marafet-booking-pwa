/** Образец по данным публичной группы ВК (https://vk.com/zerkalo_studia). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "zerkalo-studia",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Студия красоты «Зеркало»",
  "shortName": "Студия «Зеркало»",
  "tagline": "Студия красоты в Копейске: стрижки, ногти, макияж",
  "description": "Студия красоты «Зеркало» в Копейске. Команда единомышленников и персональный подход: стрижки, причёски, укладки, макияж, ногти. Возможен выезд на дом на стрижки, причёски, укладки и макияж по предварительной записи.",
  "city": "Копейск",
  "address": "пр. Славы, 30",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 932 304-08-01",
    "phoneE164": "+79323040801",
    "vk": "https://vk.com/zerkalo_studia",
    "vkMessage": "https://vk.me/zerkalo_studia"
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
      "primary": "#A85A2E",
      "primaryHover": "#8F4D27",
      "onPrimary": "#FFFFFF",
      "accent": "#8F4D27"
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
      "title": "Команда единомышленников",
      "text": "Мастера советуются друг с другом и подстрахуют, это гарантия качества."
    },
    {
      "title": "Персональный подход",
      "text": "К каждому гостю подбирают процедуры индивидуально."
    },
    {
      "title": "Выезд на дом",
      "text": "Стрижки, причёски, укладки и макияж — по предварительной записи."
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
      "id": "bondirovanie",
      "name": "Витаминное бондирование ногтей",
      "category": "Ногти",
      "description": "",
      "price": {
        "amount": 2000,
        "from": false
      },
      "durationMinutes": 90
    },
    {
      "id": "strizhka",
      "name": "Стрижки",
      "category": "Волосы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
    },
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
      "id": "makiyazh",
      "name": "Макияж",
      "category": "Макияж",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 60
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
      "alt": "Фото из группы Студия красоты «Зеркало»"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Зеркало»"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Зеркало»"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Студия красоты «Зеркало»"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Есть ли выезд на дом?",
      "Как найти студию?"
    ]
  },
  "pwa": {
    "shortName": "Студия «Зерк",
    "icon": "logo.png"
  }
});
