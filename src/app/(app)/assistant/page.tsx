import { getAiQueryHistory } from "@/lib/queries/assistant";
import { AssistantChat } from "@/components/assistant/assistant-chat";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const supabase = await createClient();
  const history = await getAiQueryHistory(supabase);

  return (
    <div className="max-w-2xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">AI Ассистент</h1>
      <AssistantChat initialHistory={history} />
    </div>
  );
}
