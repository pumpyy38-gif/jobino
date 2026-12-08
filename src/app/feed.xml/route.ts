import { q } from '@/lib/db'
import { abs, SITE_NAME, SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const rfc822 = (d: Date | string) => new Date(d).toUTCString()

export async function GET() {
  const vacancies = await q<{
    id: string
    title: string
    company_name: string | null
    city_slug: string
    city_name: string
    description: string
    published_at: string
  }>(
    `select v.id::text as id, v.title, c.name as company_name, ci.slug as city_slug, ci.name as city_name,
            v.description, v.published_at
     from vacancies v
     join cities ci on ci.id = v.city_id
     left join companies c on c.id = v.company_id
     where v.status = 'active'
     order by v.published_at desc
     limit 25`,
  )

  const posts = await q<{ slug: string; title: string; excerpt: string; body: string; published_at: string }>(
    `select slug, title, excerpt, body, published_at from postings where is_published = true order by published_at desc limit 15`,
  )

  const items = [
    ...vacancies.map((v) => ({
      title: `${v.title} — ${v.company_name || 'работодатель'}, ${v.city_name}`,
      link: abs(`/${v.city_slug}/vacancy/${v.id}`),
      guid: abs(`/${v.city_slug}/vacancy/${v.id}`),
      date: v.published_at,
      description: v.description.replace(/[#*_>`]/g, '').replace(/\s+/g, ' ').slice(0, 400),
    })),
    ...posts.map((p) => ({
      title: p.title,
      link: abs(`/blog/${p.slug}`),
      guid: abs(`/blog/${p.slug}`),
      date: p.published_at,
      description: p.excerpt,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE_NAME)} — вакансии и статьи о работе</title>
<link>${SITE_URL}/</link>
<description>Свежие вакансии по всей России и разборы рынка труда: зарплаты, условия, как устроиться без опыта.</description>
<language>ru</language>
<lastBuildDate>${rfc822(new Date())}</lastBuildDate>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (i) => `<item>
<title>${esc(i.title)}</title>
<link>${i.link}</link>
<guid isPermaLink="true">${i.guid}</guid>
<pubDate>${rfc822(i.date)}</pubDate>
<description>${esc(i.description)}</description>
</item>`,
  )
  .join('\n')}
</channel>
</rss>`

  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
