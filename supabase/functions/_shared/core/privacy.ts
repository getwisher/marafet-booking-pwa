/**
 * Персональные данные и ИИ: модель работает за рубежом, поэтому телефоны, почта, госномера
 * и имена клиентов до неё не доходят (152-ФЗ, трансграничная передача).
 */

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
// кандидат в телефон: цифры с разделителями; телефоном считаем при 10–12 цифрах (цены и время короче)
const PHONE_CANDIDATE = /\+?\d[\d\s\-().]{8,}\d/g;
// госномер РФ: А123ВС45 / А 123 ВС 145, буквы кириллицей или похожие латинские
const PLATE = /(?<![\p{L}\d])[АВЕКМНОРСТУХABEKMHOPCTYX]\s?\d{3}\s?[АВЕКМНОРСТУХABEKMHOPCTYX]{2}\s?\d{2,3}(?![\p{L}\d])/giu;

/** Убирает из текста телефоны, почту и госномера. */
export function scrubPersonal(text: string): string {
  return text
    .replace(EMAIL, "[почта скрыта]")
    .replace(PHONE_CANDIDATE, (m) => {
      const digits = m.replace(/\D/g, "").length;
      return digits >= 10 && digits <= 12 ? "[телефон скрыт]" : m;
    })
    .replace(PLATE, "[номер скрыт]");
}

/** ключ клиента, у которого в Supabase нет имени — только ссылка на «сейф» */
export const REF = "ref:";

/**
 * Метки вместо имён клиентов: модель видит «[К1]», владелец в ответе — настоящее имя.
 * Одна метка на имя в пределах запроса.
 */
export class Pseudonyms {
  private byName = new Map<string, string>();
  private byAlias = new Map<string, string>();

  alias(name: string): string {
    const key = name.trim();
    if (!key) return key;
    let a = this.byName.get(key.toLowerCase());
    if (!a) {
      a = `[К${this.byName.size + 1}]`;
      this.byName.set(key.toLowerCase(), a);
      this.byAlias.set(a, key);
    }
    return a;
  }

  /** Заменяет известные имена на метки — для истории диалога и вопроса владельца. */
  hide(text: string): string {
    let out = text;
    const names = [...this.byName.keys()].sort((a, b) => b.length - a.length);
    for (const n of names) {
      const re = new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "giu");
      out = out.replace(re, this.byName.get(n)!);
    }
    return out;
  }

  /** Возвращает имена на место меток. Метки клиентов из «сейфа» (ref:…) остаются — имена подставит браузер владельца. */
  restore(text: string): string {
    return text.replace(/\[К\d+\]/g, (a) => {
      const name = this.byAlias.get(a);
      return name && !name.startsWith(REF) ? name : a;
    });
  }

  /** Метки клиентов, чьи контакты в «сейфе»: метка → contactRef. */
  refLabels(): Record<string, string> {
    return Object.fromEntries([...this.byAlias].filter(([, n]) => n.startsWith(REF)).map(([a, n]) => [a, n.slice(REF.length)]));
  }
}
