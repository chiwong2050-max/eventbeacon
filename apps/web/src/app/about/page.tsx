import type { Metadata } from 'next';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDict(locale);
  return {
    title: dict.aboutTitle,
    description:
      'What EventBeacon is, how listings work, and how we keep it free and local.',
    openGraph: { title: dict.aboutTitle, url: localePath(locale, '/about') },
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold">{dict.aboutTitle}</h1>
      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>{dict.aboutPara1}</p>
        <p>{dict.aboutPara2}</p>
        <p>{dict.aboutPara3}</p>
      </div>
    </main>
  );
}
