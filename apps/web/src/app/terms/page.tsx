import Breadcrumbs from '@/components/Breadcrumbs';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export const metadata = {
  title: 'Terms of Use',
  description: 'The simple terms for using EventBeacon and submitting events.',
  alternates: { canonical: '/terms' },
};

export default async function TermsPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerTerms }]}
      />
      <h1 className="text-3xl font-bold">Terms of Use</h1>
      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>
          EventBeacon is a free directory of event listings. By using this website you agree to
          these simple terms.
        </p>
        <p>
          <strong>Listings.</strong> Event details come from organisers, public community calendars
          and user submissions. We review submissions but can&apos;t guarantee that every detail is
          accurate or current. Always check with the organiser using the link on each event page
          before making plans.
        </p>
        <p>
          <strong>No ticket sales.</strong> We never sell tickets and never take payment. Any
          booking you make is directly with the event organiser.
        </p>
        <p>
          <strong>Acceptable use.</strong> Please don&apos;t submit false, misleading, inappropriate
          or spam listings. We may remove listings and block submitters who break this rule.
        </p>
        <p>
          <strong>Liability.</strong> The site is provided &quot;as is&quot;. To the fullest extent
          permitted by law, we are not liable for any loss arising from your use of the site or
          reliance on listings.
        </p>
        <p>
          <strong>Changes.</strong> We may update these terms from time to time. Continued use of
          the site means you accept the current version.
        </p>
        <p>Questions? Use the contact form on our Contact page.</p>
      </div>
    </main>
  );
}
