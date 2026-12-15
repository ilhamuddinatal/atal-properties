import { NotificationsClient } from "@/components/notifications-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <NotificationsClient locale={locale as Locale} />;
}
