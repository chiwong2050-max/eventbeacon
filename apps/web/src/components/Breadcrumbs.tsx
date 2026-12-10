import Link from 'next/link';
import { SITE_URL } from '@/lib/site';
import { getDict, type Locale } from '@/lib/i18n';

type Crumb = { name: string; href?: string };

// Visible breadcrumbs + BreadcrumbList JSON-LD, rendered server-side.
export default function Breadcrumbs({ items, locale = 'en' }: { items: Crumb[]; locale?: Locale }) {
  const dict = getDict(locale);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(c.href ? { item: `${SITE_URL}${c.href}` } : {}),
    })),
  };

  return (
    <nav aria-label={dict.breadcrumbAria} className="text-sm mb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {c.href ? (
              <Link href={c.href} className="text-[#C2571B] underline">
                {c.name}
              </Link>
            ) : (
              <span aria-current="page" className="text-stone-600">
                {c.name}
              </span>
            )}
            {i < items.length - 1 && (
              <span aria-hidden="true" className="text-stone-400">
                /
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
