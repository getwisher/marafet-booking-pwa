/** Образец по данным публичной группы ВК (https://vk.com/kk_api). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "api-chelyabinsk",
  "status": "sample",
  "sampleNote": "Цены на процедуры в группе не опубликованы (их присылают в сообщениях) — указано «по запросу». График и длительность типовые, салон их не подтвердил.",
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
      "primary": "#D4A992",
      "primaryHover": "#DCB8A6",
      "onPrimary": "#16130A",
      "accent": "#8A6652"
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
      "title": "Акции 3 + 1",
      "text": "С 5 по 25 октября: пилинги, биоревитализация, игольчатый радиолифтинг и фотоомоложение — четвёртая процедура в подарок."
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
      "id": "piling",
      "name": "Пилинг",
      "category": "Лицо",
      "description": "Обновление кожи, выравнивание рельефа и тона, сужение пор.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "bioreviz-tregaloza",
      "name": "Биоревитализация с трегалозой",
      "category": "Лицо",
      "description": "Глубокое увлажнение, питание и восстановление кожи.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "zolotoy-kollagen",
      "name": "Биоревитализация: золотой коллаген",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "global-nad",
      "name": "Биоревитализация: Global NAD+",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "problemnaya-kozha",
      "name": "Биоревитализация для проблемной кожи",
      "category": "Лицо",
      "description": "",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "radiolifting",
      "name": "Игольчатый радиолифтинг",
      "category": "Аппаратная косметология",
      "description": "Лифтинг и подтяжка кожи, стимуляция коллагена и эластина.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 90
    },
    {
      "id": "fotoomolozhenie",
      "name": "Фотоомоложение Lumenis M22",
      "category": "Аппаратная косметология",
      "description": "Устранение пигментации и сосудистых изменений, выравнивание тона.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "ultraformer",
      "name": "Ультразвуковой лифтинг UltraFormer MPT",
      "category": "Аппаратная косметология",
      "description": "",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 90
    },
    {
      "id": "inekcii",
      "name": "Инъекционные процедуры",
      "category": "Инъекции",
      "description": "",
      "price": {
        "amount": 0,
        "from": false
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
        "from": false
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
        "from": false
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
        "from": false
      },
      "durationMinutes": 150
    }
  ],
  "gallery": [
    {
      "id": "foto-1",
      "photo": "photos/g1.jpg",
      "caption": "Фото из группы салона ВКонтакте",
      "alt": "Фото из группы Клуб Красоты АПИ"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Фото из группы салона ВКонтакте",
      "alt": "Фото из группы Клуб Красоты АПИ"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Фото из группы салона ВКонтакте",
      "alt": "Фото из группы Клуб Красоты АПИ"
    }
  ],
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
