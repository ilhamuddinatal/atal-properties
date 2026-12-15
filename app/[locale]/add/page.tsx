import { AddClient } from "@/components/add-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; return <AddClient locale={locale as Locale} />;
}
