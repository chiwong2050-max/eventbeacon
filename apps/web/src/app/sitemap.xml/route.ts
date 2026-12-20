import { getSitemapGroups, renderSitemapIndex } from '@/lib/sitemap';

export const dynamic = 'force-dynamic';

export async function GET() {
  const groups = await getSitemapGroups();
  return new Response(renderSitemapIndex(groups), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=600',
    },
  });
}
