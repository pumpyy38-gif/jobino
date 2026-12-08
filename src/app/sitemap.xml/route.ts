import { q } from '@/lib/db'
import { SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const PER_CHUNK = 20000

export async function GET() {
  const [vac] = await q<{ c: string }>(`select count(*)::int as c from vacancies where status = 'active'`)
  const total = Number(vac?.c ?? 0)
  const chunks = Math.max(1, Math.ceil(total / PER_CHUNK))

  const parts: string[] = []
  const add = (loc: string, lastmod?: string) =>
    parts.push(`<sitemap><loc>${SITE_URL}${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</sitemap>`)

  const today = new Date().toISOString().slice(0, 10)
  add('/sitemaps/pages.xml', today)
  add('/sitemaps/professions.xml', today)
  add('/sitemaps/blog.xml', today)
  add('/sitemaps/companies.xml', today)
  for (let i = 1; i <= chunks; i++) add(`/sitemaps/vacancies-${i}.xml`, today)

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${parts.join('\n')}
</sitemapindex>`

  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
