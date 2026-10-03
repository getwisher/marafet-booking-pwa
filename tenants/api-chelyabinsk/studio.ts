/** Образец по данным публичной группы ВК (https://vk.com/kk_api). Цвета и логотип временные — заменить по логотипу студии. */
import { defineStudio } from "../../supabase/functions/_shared/core/studioSchema.ts";

export default defineStudio({
  "slug": "api-chelyabinsk",
  "status": "sample",
  "sampleNote": "Образец сайта: цены на процедуры в группе не опубликованы (их присылают в сообщениях), график и длительность ориентировочные.",
  "name": "Клуб Красоты АПИ",
  "shortName": "Клуб красоты АПИ",
  "tagline": "Косметология, массаж, маникюр и аппаратные процедуры",
  "description": "Косметология, массаж и аппаратные процедуры. Медицинская лицензия, работаем с 1999 года.",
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
      "primary": "#9A6A52",
      "primaryHover": "#855A45",
      "onPrimary": "#FFFFFF",
      "accent": "#8A5A44"
    },
    "glassTint": "rgba(251, 247, 244, 0.82)",
    "fonts": {
      "heading": "Manrope",
      "body": "Manrope"
    },
    "radius": 14,
    "logo": "logo.png",
    "heroPhoto": "photos/hero.jpg"
  },
  "infoCards": [
    {
      "title": "Работаем с 1999 года",
      "text": "Более 25 лет заботимся о красоте клиентов, 73% приходят по рекомендации."
    },
    {
      "title": "Медицинская лицензия",
      "text": "Профессиональный косметологический центр: аппаратные технологии, инъекции, пилинги."
    },
    {
      "title": "Акции 3 + 1",
      "text": "С 5 по 25 октября: пилинги, биоревитализация, радиолифтинг и фотоомоложение — четвёртая процедура в подарок."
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
      "description": "Биоревитализация с золотым коллагеном: увлажнение и упругость кожи.",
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
      "description": "Биоревитализация препаратом Global NAD+: восстановление и сияние кожи.",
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
      "description": "Подбирается косметологом для проблемной кожи.",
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
      "description": "Микрофокусированный ультразвук: лифтинг без операции.",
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
      "description": "Процедуры подберёт косметолог на консультации.",
      "price": {
        "amount": 0,
        "from": false
      },
      "durationMinutes": 60
    },
    {
      "id": "massazh",
      "name": "Массаж",
      "category": "Тело",
      "description": "Массаж лица и тела, программа подбирается на консультации.",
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
      "description": "Массаж и аппаратные процедуры для тела.",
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
      "description": "Маникюр, педикюр и покрытие.",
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
      "description": "Перманентный макияж бровей, губ и век.",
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
      "caption": "Команда клуба красоты",
      "alt": "Команда клуба красоты, Клуб Красоты АПИ"
    },
    {
      "id": "foto-2",
      "photo": "photos/g2.jpg",
      "caption": "Специалист клуба",
      "alt": "Специалист клуба, Клуб Красоты АПИ"
    },
    {
      "id": "foto-3",
      "photo": "photos/g3.jpg",
      "caption": "Специалист клуба",
      "alt": "Специалист клуба, Клуб Красоты АПИ"
    },
    {
      "id": "foto-4",
      "photo": "photos/g4.jpg",
      "caption": "Специалист клуба",
      "alt": "Специалист клуба, Клуб Красоты АПИ"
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
  },
  "niche": "beauty"
});
