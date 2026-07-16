import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildFinancialSnapshot, snapshotToPromptText } from "@/lib/ai/snapshot";
import { askGemini } from "@/lib/ai/gemini";
import { logAiQuery } from "@/lib/queries/assistant";

export async function POST(request: Request) {
  try {
    const { question } = (await request.json()) as { question: string };
    if (!question || !question.trim()) {
      return NextResponse.json({ error: "Вопрос пуст" }, { status: 400 });
    }

    const supabase = await createClient();
    const snapshot = await buildFinancialSnapshot(supabase);
    const context = snapshotToPromptText(snapshot);

    const prompt = `Ты — встроенный в личное финансовое приложение ИИ-ассистент в роли финансового директора пользователя. Отвечай по-русски, по делу, без markdown-разметки (без **, без списков с тире — связный текст, как будто говоришь вслух). Никогда не придумывай цифры, которых нет в данных ниже — если для точного ответа не хватает данных, честно скажи об этом, вместо того чтобы гадать.

Данные о текущем финансовом состоянии пользователя:
${context}

Вопрос пользователя: ${question}

Дай конкретный, обоснованный цифрами ответ, объясни логику коротко.`;

    const answer = await askGemini(prompt, "gemini-3.5-flash");
    await logAiQuery(supabase, question, answer, snapshot);

    return NextResponse.json({ answer });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Не удалось получить ответ ассистента";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
