// Минимальные типы Deno для проверки функций обычным tsc (в Supabase функции проверяет сам Deno).
declare namespace Deno {
  export const env: { get(name: string): string | undefined };
  export function serve(handler: (req: Request) => Response | Promise<Response>): unknown;
}
