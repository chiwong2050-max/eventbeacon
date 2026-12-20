import { getSitemapGroups, renderUrlset } from '@/lib/sitemap';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name: file } = await context.params;
  const name = file.endsWith('.xml') ? file.slice(0, -'.xml'.length) : file;
  const groups = await getSitemapGroups();
  const group = groups.find((g) => g.name === name);

  if (!group) {
    return new Response('Sitemap not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return new Response(renderUrlset(group), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=600',
    },
  });
}
