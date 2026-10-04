/** Образец по данным публичной страницы ВК (https://vk.com/club224210853). */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "yulia-maramzina",
  "status": "sample",
  "niche": "beauty",
  "sampleNote": "Данные взяты из публичной страницы ВК. Адрес и график в группе не найдены, цены на уход и PDRN не опубликованы, длительность типовая.",
  "name": "Косметолог Юлия Марамзина",
  "shortName": "Юлия Марамзина",
  "tagline": "Косметолог-эстет в Челябинске: уходовые процедуры, ваксинг",
  "description": "Косметолог-эстет в Челябинске: чистки лица, уходовые процедуры, шугаринг и ваксинг. Стерильные инструменты и лечебная космецевтика на травах израильского бренда ONmacabim.",
  "city": "Челябинск",
  "address": "адрес уточняется",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 992 528-36-13",
    "phoneE164": "+79925283613",
    "vk": "https://vk.com/club224210853",
    "vkMessage": "https://vk.me/club224210853"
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
      "primary": "#5A795A",
      "primaryHover": "#4D674D",
      "onPrimary": "#FFFFFF",
      "accent": "#4D674D"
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
      "title": "Космецевтика ONmacabim",
      "text": "Лечебная космецевтика на травах израильского бренда и стерильные инструменты."
    },
    {
      "title": "Для любого возраста",
      "text": "Уходовые процедуры для подростков и взрослых клиентов."
    },
    {
      "title": "Забота и рекомендации",
      "text": "К процедурам даются советы по питанию и приёму БАДов."
    }
  ],
  "booking": {
    "slotStepMinutes": 30,
    "bufferMinutes": 15,
    "minLeadMinutes": 60,
    "horizonDays": 30,
    "cancelUntilHours": 3,
    "rules": []
  },
  "schedule": {
    "week": {
      "mon": {
        "open": "10:00",
        "close": "19:00"
      },
      "tue": {
        "open": "10:00",
        "close": "19:00"
      },
      "wed": {
        "open": "10:00",
        "close": "19:00"
      },
      "thu": {
        "open": "10:00",
        "close": "19:00"
      },
      "fri": {
        "open": "10:00",
        "close": "19:00"
      },
      "sat": {
        "open": "10:00",
        "close": "19:00"
      },
      "sun": null
    },
    "closedDates": []
  },
  "boxes": [
    {
      "id": "box-1",
      "name": "Кабинет"
    }
  ],
  "services": [
    {
      "id": "chistka-lica",
      "name": "Чистка лица",
      "category": "Лицо",
      "description": "Подбирается по состоянию кожи на консультации.",
      "price": {
        "amount": 3000,
        "to": 4000,
        "from": false
      },
      "durationMinutes": 90
    },
    {
      "id": "uhod",
      "name": "Уходовая процедура для лица",
      "category": "Лицо",
      "description": "Программа ухода для клиентов любого возраста, от подростков до зрелых.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "pdrn",
      "name": "Процедура с препаратом PDRN Millionaire",
      "category": "Лицо",
      "description": "Регенерация и стимуляция кожи, упругость, миорелаксация, увлажнение. Подходит при мелких морщинах, для заполнения складок, лифтинг-эффекта и коррекции овала лица.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "shugaring",
      "name": "Шугаринг",
      "category": "Эпиляция",
      "description": "Цена зависит от зоны.",
      "price": {
        "amount": 300,
        "to": 1500,
        "from": false
      },
      "durationMinutes": 45
    },
    {
      "id": "vaksing",
      "name": "Ваксинг",
      "category": "Эпиляция",
      "description": "",
      "price": {
        "amount": 1500,
        "from": false
      },
      "durationMinutes": 45
    },
    {
      "id": "konsultaciya",
      "name": "Консультация косметолога",
      "category": "Консультации",
      "description": "Подберём уход под вашу кожу и задачи.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 30
    }
  ],
  "gallery": [
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Юлия Марамзина",
      "alt": "Косметолог Юлия Марамзина"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит ваксинг?",
      "Как с вами связаться?"
    ]
  },
  "pwa": {
    "shortName": "Юлия",
    "icon": "logo.png"
  },
  "about": {
    "title": "О мастере",
    "photoId": "foto-2",
    "paragraphs": [
      "Меня зовут Юлия Марамзина — косметолог-эстет, жена, мама и ваш новый друг. Я лёгкая на подъём, люблю общение, готовку, путешествия и заботу о себе.",
      "Провожу уходовые процедуры для клиентов всех возрастов — от подростков до зрелых. Работаю со стерильными инструментами и лечебной космецевтикой на травах израильского бренда ONmacabim.",
      "Считаю, что внешняя красота и забота о себе сочетаются с внутренним здоровьем: процедуры сопровождаются рекомендациями по питанию и приёму БАДов."
    ]
  }
});
