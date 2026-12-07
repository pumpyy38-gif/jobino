import { NextResponse } from 'next/server'
import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Подсказки городов для поиска: /api/cities?q=иже */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const term = (url.searchParams.get('q') || '').trim().slice(0, 40)
  const slug = (url.searchParams.get('slug') || '').trim().slice(0, 60)

  if (slug) {
    const one = await q<{ name: string; slug: string; prepositional: string | null; vacancies_count: number }>(
      `select name, slug, prepositional, vacancies_count from cities where slug = $1 limit 1`,
      [slug],
    )
    return NextResponse.json({ city: one[0] || null })
  }
  const rows = term
    ? await q<{ name: string; slug: string; vacancies_count: number }>(
        `select name, slug, vacancies_count from cities
         where lower(name) like '%' || lower($1) || '%'
         order by (lower(name) like lower($1) || '%') desc, vacancies_count desc, name
         limit 14`,
        [term],
      )
    : await q<{ name: string; slug: string; vacancies_count: number }>(
        `select name, slug, vacancies_count from cities
         where is_active order by vacancies_count desc, name limit 14`,
      )
  return NextResponse.json({ items: rows })
}
