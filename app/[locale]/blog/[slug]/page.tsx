import { BlogDetail } from "@/components/blog-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  return <BlogDetail locale={locale as Locale} slug={slug} />;
}
