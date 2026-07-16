import { createBrowserClient } from "@supabase/ssr";

/**
 * Клиент для браузера. Используется во всех "use client" компонентах
 * (формы, кнопки удаления и т.п.) — там, где действие происходит
 * прямо в браузере пользователя после того, как он вошёл в систему.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
