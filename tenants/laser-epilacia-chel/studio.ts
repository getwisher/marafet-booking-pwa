/** Образец по данным публичной группы ВК (https://vk.com/lasernaya_epilacia_chelyabinsk). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "laser-epilacia-chel",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Адрес в группе не найден; цены — акционные из группы. График, число мастеров, длительность процедур и цены (кроме указанных в группе ВК) — типовые, салон их ещё не подтвердил.",
  "niche": "beauty",
  "name": "Лазерная эпиляция | кресло Кегеля",
  "shortName": "Лазерная эпиляция",
  "tagline": "Лазерная эпиляция, чистки лица и программы ухода",
  "description": "Лазерная эпиляция в Челябинске, процедуры на кресле Кегеля, чистки лица и программы ухода. В группе опубликованы акционные цены на комплексы.",
  "city": "Челябинск",
  "address": "Челябинск, адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 912 326-82-16",
    "phoneE164": "+79123268216",
    "vk": "https://vk.com/lasernaya_epilacia_chelyabinsk",
    "vkMessage": "https://vk.me/lasernaya_epilacia_chelyabinsk"
  },
  "brand": {
    "scheme": "dark",
    "colors": {
      "bg": "#121315",
      "surface": "#1C1E21",
      "surfaceRaised": "#282B2F",
      "border": "#3A3E43",
      "text": "#F2EEE6",
      "textMuted": "#B4B0A8",
      "primary": "#C9A24B",
      "primaryHover": "#D3B36B",
      "onPrimary": "#16130A",
      "accent": "#E4D1A5"
    },
    "glassTint": "rgba(18, 19, 21, 0.78)",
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
      "title": "Акционные комплексы",
      "text": "Бикини, подмышки, ноги — выгоднее комплексом."
    },
    {
      "title": "Уход за лицом",
      "text": "Чистки, пилинги, карбокситерапия, программа «Анти акне»."
    },
    {
      "title": "Кресло Кегеля",
      "text": "Процедуры на кресле Кегеля."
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
      "id": "bikini-podmyshki",
      "name": "Бикини + подмышки",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 1900,
        "from": true
      },
      "durationMinutes": 40
    },
    {
      "id": "bikini-podmyshki-golen",
      "name": "Бикини + подмышки + голень",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 3200,
        "from": true
      },
      "durationMinutes": 60
    },
    {
      "id": "bikini-podmyshki-nogi",
      "name": "Бикини + подмышки + ноги полностью",
      "category": "Лазерная эпиляция",
      "description": "",
      "price": {
        "amount": 3900,
        "from": true
      },
      "durationMinutes": 75
    },
    {
      "id": "chistka-piling",
      "name": "Комбинированная чистка с уходом + миндальный пилинг",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 2500,
        "from": true
      },
      "durationMinutes": 90
    },
    {
      "id": "chistka-karboksi",
      "name": "Комбинированная чистка + карбокситерапия",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 3800,
        "from": true
      },
      "durationMinutes": 100
    },
    {
      "id": "anti-akne",
      "name": "Программа «Анти акне» (9 этапов)",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 3900,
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
      "alt": "Фото из группы Лазерная эпиляция | кресло Кегеля"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Лазерная эпиляция | кресло Кегеля"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы Лазерная эпиляция | кресло Кегеля"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит бикини + подмышки?",
      "Где находится салон?"
    ]
  },
  "pwa": {
    "shortName": "Лазерная эпи",
    "icon": "logo.png"
  }
});
