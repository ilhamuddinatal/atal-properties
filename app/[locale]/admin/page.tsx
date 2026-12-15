import { AdminClient } from "@/components/admin-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; return <AdminClient locale={locale as Locale} />;
}
