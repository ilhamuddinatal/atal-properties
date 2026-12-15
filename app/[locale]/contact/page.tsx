import { ContactPage } from "@/components/static-pages";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <ContactPage locale={locale as Locale} />;
}
