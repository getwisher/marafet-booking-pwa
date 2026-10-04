/** Образец по данным публичной группы ВК (https://vk.com/std1798). Цвета, логотип и фото — из группы, уточнить у студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "std1798",
  "status": "sample",
  "sampleNote": "Данные взяты из публичной группы ВК. Студия работает на трёх адресах — показан один (Кислородная, 7А). График, число боксов, длительность работ и цены (кроме указанных в группе ВК) — типовые, студия их ещё не подтвердила.",
  "name": "DETAILING STUDIO 1798",
  "shortName": "STD 1798",
  "tagline": "Защита и уход за автомобилем, сигнализации, шумоизоляция, малярные работы",
  "description": "Студия детейлинга в Екатеринбурге: оклейка виниловой и полиуретановой плёнкой, установка автосигнализаций, шумоизоляция салона, дополнительное оборудование. Новое направление: покраска кузовных элементов и локальные малярные работы.",
  "city": "Екатеринбург",
  "address": "Кислородная улица, 7А",
  "timezone": "Asia/Yekaterinburg",
  "contacts": {
    "phoneDisplay": "+7 965 500-17-98",
    "phoneE164": "+79655001798",
    "vk": "https://vk.com/std1798",
    "vkMessage": "https://vk.me/std1798"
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
      "primary": "#D9D9D9",
      "primaryHover": "#E0E0E0",
      "onPrimary": "#16130A",
      "accent": "#ECECEC"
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
      "title": "Три адреса",
      "text": "Студия принимает в Екатеринбурге на трёх площадках."
    },
    {
      "title": "Малярные работы",
      "text": "Покраска кузовных элементов, восстановление деталей после повреждений."
    },
    {
      "title": "Защита и тишина",
      "text": "Оклейка плёнками и шумоизоляция салона."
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
      "name": "Бокс 1"
    },
    {
      "id": "box-2",
      "name": "Бокс 2"
    },
    {
      "id": "box-3",
      "name": "Бокс 3"
    }
  ],
  "services": [
    {
      "id": "oklejka",
      "name": "Оклейка виниловой и полиуретановой плёнкой",
      "category": "Кузов",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    },
    {
      "id": "signalizaciya",
      "name": "Установка автосигнализации StarLine, Pandora или Призрак",
      "category": "Электрика",
      "description": "",
      "price": {
        "amount": 26000,
        "from": true
      },
      "durationMinutes": 240
    },
    {
      "id": "shum",
      "name": "Шумоизоляция салона (крыша, двери, пол, арки, багажник)",
      "category": "Салон",
      "description": "",
      "price": {
        "amount": 75000,
        "from": true
      },
      "durationMinutes": 1440,
      "multiDay": true
    },
    {
      "id": "dop",
      "name": "Установка дополнительного оборудования",
      "category": "Электрика",
      "description": "",
      "price": {
        "amount": 2000,
        "from": true
      },
      "durationMinutes": 120
    },
    {
      "id": "pokraska",
      "name": "Покраска кузовных элементов",
      "category": "Малярные работы",
      "description": "",
      "price": {
        "amount": 0,
        "from": true
      },
      "durationMinutes": 720,
      "multiDay": true
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы DETAILING STUDIO 1798"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы DETAILING STUDIO 1798"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы DETAILING STUDIO 1798"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Фото из группы ВКонтакте",
      "alt": "Фото из группы DETAILING STUDIO 1798"
    }
  ],
  "assistant": {
    "clientExamples": [
      "Когда ближайшее окно?",
      "Сколько стоит сигнализация?",
      "Какие у вас адреса?"
    ]
  },
  "pwa": {
    "shortName": "STD 1798",
    "icon": "logo.png"
  }
});
