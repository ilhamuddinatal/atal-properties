import { SavedSearchesClient } from "@/components/tools-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <SavedSearchesClient locale={locale as Locale} />;
}
