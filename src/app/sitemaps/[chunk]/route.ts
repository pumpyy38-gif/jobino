import { q } from '@/lib/db'
import { SITE_URL } from '@/lib/seo'
import { FILTER_TAGS } from '@/lib/ui'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const PER_CHUNK = 20000

function urlset(entries: Array<{ loc: string; lastmod?: string; priority?: string }>) {
  const items = entries.map(
    (e) =>
      `<url><loc>${SITE_URL}${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${
        e.priority ? `<priority>${e.priority}</priority>` : ''
      }</url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items.join('\n')}
</urlset>`
}

const xml = (body: string) => new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })

export async function GET(_req: Request, ctx: { params: Promise<{ chunk: string }> }) {
  const { chunk: raw } = await ctx.params
  const chunk = raw.replace(/\.xml$/i, '')
  const today = new Date().toISOString().slice(0, 10)

  if (chunk === 'pages') {
    const cities = await q<{ slug: string }>(`select slug from cities where vacancies_count > 0 order by vacancies_count desc`)
    const entries: Array<{ loc: string; lastmod?: string; priority?: string }> = [
      { loc: '/', priority: '1.0' },
      { loc: '/poisk', priority: '0.7' },
      { loc: '/zarplaty', priority: '0.7' },
      { loc: '/goroda', priority: '0.6' },
      { loc: '/employer', priority: '0.6' },
      { loc: '/professii', priority: '0.8' },
      { loc: '/blog', priority: '0.5' },
      { loc: '/policy', priority: '0.2' },
    ]
    for (const c of cities) {
      entries.push({ loc: `/${c.slug}`, lastmod: today, priority: '0.9' })
      entries.push({ loc: `/${c.slug}/vacancies`, lastmod: today, priority: '0.8' })
      entries.push({ loc: `/${c.slug}/salary`, lastmod: today, priority: '0.6' })
    }
    return xml(urlset(entries))
  }

  if (chunk === 'professions') {
    // Только страницы с данными: профессия×город (≥3 вакансии), зарплаты и теги.
    const pairs = await q<{ city_slug: string; prof_slug: string }>(
      `select ci.slug as city_slug, p.slug as prof_slug
       from vacancies v join cities ci on ci.id = v.city_id join professions p on p.id = v.profession_id
       where v.status='active' and p.slug <> 'raznoe'
       group by ci.slug, p.slug having count(*) >= 3`,
    )
    const tagRows = await q<{ city_slug: string; tag: string }>(
      `select ci.slug as city_slug, t.tag
       from vacancies v join cities ci on ci.id = v.city_id, unnest(v.tags) as t(tag)
       where v.status='active' group by ci.slug, t.tag having count(*) >= 3`,
    )
    const nationalProfs = await q<{ slug: string }>(
      `select p.slug from professions p
       join vacancies v on v.profession_id = p.id and v.status='active'
       group by p.slug order by count(*) desc`,
    )
    const entries = [
      { loc: '/professii', lastmod: today, priority: '0.8' },
      ...nationalProfs.map((p) => ({ loc: `/professii/${p.slug}`, lastmod: today, priority: '0.8' })),
      ...pairs.map((p) => ({ loc: `/${p.city_slug}/vacancies/${p.prof_slug}`, lastmod: today, priority: '0.8' })),
      ...pairs.map((p) => ({ loc: `/${p.city_slug}/salary/${p.prof_slug}`, lastmod: today, priority: '0.6' })),
      ...tagRows
        .filter((t) => FILTER_TAGS.includes(t.tag))
        .map((t) => ({ loc: `/${t.city_slug}/vacancies/${t.tag}`, lastmod: today, priority: '0.7' })),
    ]
    return xml(urlset(entries))
  }

  if (chunk === 'blog') {
    const posts = await q<{ slug: string }>(`select slug from postings where is_published = true`)
    return xml(urlset(posts.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: today, priority: '0.5' }))))
  }

  if (chunk === 'companies') {
    const rows = await q<{ slug: string }>(
      `select c.slug from companies c
       join vacancies v on v.company_id = c.id and v.status = 'active'
       group by c.slug order by count(*) desc`,
    )
    return xml(urlset(rows.map((r) => ({ loc: `/company/${r.slug}`, lastmod: today, priority: '0.6' }))))
  }

  const m = /^vacancies-(\d+)$/.exec(chunk)
  if (!m) return new Response('Not found', { status: 404 })

  const page = Math.max(1, Number(m[1]))
  const rows = await q<{ id: string; city_slug: string; updated_at: string }>(
    `select v.id::text as id, ci.slug as city_slug, v.updated_at
     from vacancies v join cities ci on ci.id = v.city_id
     where v.status = 'active'
     order by v.id
     limit ${PER_CHUNK} offset ${(page - 1) * PER_CHUNK}`,
  )
  if (!rows.length) return new Response('Not found', { status: 404 })

  return xml(
    urlset(
      rows.map((r) => ({
        loc: `/${r.city_slug}/vacancy/${r.id}`,
        lastmod: new Date(r.updated_at).toISOString().slice(0, 10),
        priority: '0.6',
      })),
    ),
  )
}
