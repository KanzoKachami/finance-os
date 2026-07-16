import { GoogleGenAI } from "@google/genai";

/**
 * Единственное место в приложении, которое говорит с Gemini API.
 * Работает ТОЛЬКО на сервере (Route Handlers) — ключ GEMINI_API_KEY
 * не имеет префикса NEXT_PUBLIC_, поэтому в браузер он не попадает.
 *
 * Важно: Gemini здесь используется только чтобы облечь в текст цифры,
 * которые уже посчитаны нашими engine-функциями (DebtEngine, ForecastEngine
 * и т.д.) — сама модель не должна ничего считать заново.
 *
 * Модель по умолчанию — flash-lite: у него в разы выше дневная бесплатная
 * квота, чем у flash, а для короткой сводки (не сложного рассуждения)
 * этого с запасом достаточно. Ассистент (реже вызывается, вручную)
 * использует более сильную flash — см. вызов ниже.
 *
 * Модели линейки Gemini 2.5 (flash / flash-lite) официально ещё не отключены
 * (шатдаун — октябрь 2026), но Google уже не выдаёт их новым проектам —
 * отсюда и ошибка 404 "no longer available to new users". Используем
 * актуальную линейку Gemini 3, которую сама Google указывает как замену.
 */
export async function askGemini(prompt: string, model: string = "gemini-3.1-flash-lite"): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY не задан. Добавьте его в Environment Variables на Vercel (см. aistudio.google.com/app/apikey)."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const MAX_ATTEMPTS = 3;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await ai.models.generateContent({ model, contents: prompt });
      return response.text ?? "";
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      const isOverloaded = raw.includes("503") || raw.includes("UNAVAILABLE") || raw.toLowerCase().includes("high demand");

      // 503 — временная перегрузка модели у Google, не ошибка кода. Стоит повторить
      // с небольшой паузой (растущей с каждой попыткой), прежде чем сдаваться.
      if (isOverloaded && attempt < MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
        continue;
      }

      if (isOverloaded) {
        throw new Error(
          "Gemini сейчас перегружен на стороне Google (временная ситуация, не ошибка приложения). Подождите немного и попробуйте ещё раз."
        );
      }
      if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || raw.toLowerCase().includes("quota")) {
        throw new Error(
          "Достигнут дневной бесплатный лимит запросов к Gemini. Попробуйте через несколько минут или завтра — лимит сбрасывается ежедневно."
        );
      }
      if (raw.includes("404") || raw.toLowerCase().includes("no longer available")) {
        throw new Error(
          "Модель Gemini, которую использует приложение, больше недоступна (Google периодически меняет состав моделей). Сообщите об этом — модель нужно будет обновить в коде."
        );
      }
      throw new Error(`Ошибка Gemini API: ${raw}`);
    }
  }

  // Недостижимо (цикл либо возвращает результат, либо бросает исключение), но нужно для TypeScript.
  throw new Error("Не удалось получить ответ от Gemini.");
}
