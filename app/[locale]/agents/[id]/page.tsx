import { AgentDetail } from "@/components/agents-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  return <AgentDetail locale={locale as Locale} id={id} />;
}
