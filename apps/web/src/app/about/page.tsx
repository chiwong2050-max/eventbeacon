import type { Metadata } from 'next';
import sql from '@/app/api/utils/sql';
import Breadcrumbs from '@/components/Breadcrumbs';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

type SourceRow = {
  key: string;
  name: string;
  licence: string | null;
  licence_url: string | null;
  attribution: string | null;
  source_url: string | null;
};

// Imported (e.g. council) event feeds and their licence terms. The table may
// not exist on every deployment, so failures fall back to no section.
async function getSources(): Promise<SourceRow[]> {
  try {
    return (await sql(
      `SELECT key, name, licence, licence_url, attribution, source_url
       FROM import_sources ORDER BY name`
    )) as SourceRow[];
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDict(locale);
  return {
    title: { absolute: dict.aboutTitle },
    description:
      'What EventBeacon is, how listings work, and how we keep it free and local.',
    alternates: { canonical: localePath(locale, '/about') },
    openGraph: {
      title: dict.aboutTitle,
      url: localePath(locale, '/about'),
      images: [
        {
          url: absoluteUrl('/og-image.png'),
          width: 1200,
          height: 630,
          alt: 'EventBeacon logo',
        },
      ],
    },
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  const sources = await getSources();
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerAbout }]}
      />
      <h1 className="text-3xl font-bold">{dict.aboutTitle}</h1>
      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>{dict.aboutPara1}</p>
        <p>{dict.aboutPara2}</p>
        <p>{dict.aboutPara3}</p>
      </div>

      {sources.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">{dict.aboutDataSourcesTitle}</h2>
          <p className="mt-2 text-stone-700">{dict.aboutDataSourcesIntro}</p>
          <ul className="mt-4 flex flex-col gap-3">
            {sources.map((s) => (
              <li key={s.key} className="bg-white border border-stone-200 rounded-2xl p-4">
                <p className="font-semibold">{s.name}</p>
                {s.attribution && <p className="text-sm text-stone-600 mt-1">{s.attribution}</p>}
                <p className="text-sm text-stone-600 mt-1">
                  {dict.aboutLicence}:{' '}
                  {s.licence_url ? (
                    <a
                      href={s.licence_url}
                      target="_blank"
                      rel="noopener nofollow"
                      className="text-[#C2571B] underline"
                    >
                      {s.licence || s.licence_url}
                    </a>
                  ) : (
                    s.licence
                  )}
                </p>
                {s.source_url && (
                  <a
                    href={s.source_url}
                    target="_blank"
                    rel="noopener nofollow"
                    className="inline-block mt-1 text-sm text-[#C2571B] underline"
                  >
                    {s.source_url}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
