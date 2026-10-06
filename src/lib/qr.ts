/**
 * QR-код для печати: строится прямо в браузере (библиотека qrcode-generator, без внешних сервисов и запросов в сеть).
 * Чёрные модули на белом фоне с «тихой зоной» в 4 модуля — так код читается любым телефоном даже с цветной визитки.
 */

const QUIET = 4;

/** Матрица модулей (true — чёрный). Уровень коррекции M: до 15% повреждений. Библиотека подгружается при первом использовании. */
export async function qrMatrix(text: string): Promise<boolean[][]> {
  const { default: qrcode } = await import("qrcode-generator");
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** Пиксели RGBA (чёрное на белом) с тихой зоной; scale — пикселей на модуль */
export function qrRgba(matrix: boolean[][], scale: number): { data: Uint8ClampedArray<ArrayBuffer>; size: number } {
  const size = (matrix.length + QUIET * 2) * scale;
  const data = new Uint8ClampedArray(new ArrayBuffer(size * size * 4)).fill(255);
  matrix.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (!dark) return;
      for (let y = 0; y < scale; y++) {
        for (let x = 0; x < scale; x++) {
          const i = (((r + QUIET) * scale + y) * size + (c + QUIET) * scale + x) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
      }
    }),
  );
  return { data, size };
}

/** PNG для печати: код не меньше 1000 px по стороне, при желании — подпись под ним */
export async function qrPng(text: string, caption?: string): Promise<Blob> {
  const matrix = await qrMatrix(text);
  const scale = Math.max(8, Math.ceil(1000 / (matrix.length + QUIET * 2)));
  const { data, size } = qrRgba(matrix, scale);
  const pad = caption ? Math.round(size * 0.14) : 0;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size + pad;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Браузер не может нарисовать картинку");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.putImageData(new ImageData(data, size, size), 0, 0);
  if (caption) {
    ctx.fillStyle = "#000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // подпись подгоняется по ширине: длинное название акции уменьшается, а не обрезается
    let font = Math.round(pad * 0.42);
    const family = '"Manrope Variable", Manrope, system-ui, sans-serif';
    do {
      ctx.font = `600 ${font}px ${family}`;
      font -= 2;
    } while (ctx.measureText(caption).width > size * 0.86 && font > 12);
    ctx.fillText(caption, size / 2, size + pad * 0.42);
  }
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Не удалось сохранить картинку"))), "image/png"));
}
