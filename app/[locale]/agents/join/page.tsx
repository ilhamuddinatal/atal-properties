import { BecomeAgent } from "@/components/agents-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <BecomeAgent locale={locale as Locale} />;
}
