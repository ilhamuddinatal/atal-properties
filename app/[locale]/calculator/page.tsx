import { CalculatorClient } from "@/components/tools-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <CalculatorClient locale={locale as Locale} />;
}
