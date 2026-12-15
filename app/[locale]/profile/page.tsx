import { ProfileClient } from "@/components/account-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; return <ProfileClient locale={locale as Locale} />;
}
