import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Клиент для сервера. Используется внутри Server Component'ов (page.tsx),
 * читает сессию пользователя из cookies запроса — благодаря этому
 * запросы к базе идут "от имени" вошедшего пользователя, а не анонимно.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as any)
            );
          } catch {
            // setAll вызывается и из Server Component'ов, где запись в cookies
            // невозможна — это ожидаемо и безопасно игнорировать, потому что
            // middleware.ts обновляет сессию отдельно на каждый запрос.
          }
        },
      },
    }
  );
}
