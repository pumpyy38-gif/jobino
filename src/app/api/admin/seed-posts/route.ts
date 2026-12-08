import { q } from '@/lib/db'
import { EXTRA_POSTS } from '@/lib/posts-extra'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Повторная заливка статей журнала из репозитория (идемпотентно, по slug).
 * Защищено Basic Auth в src/middleware.ts (путь /api/admin/*).
 */
export async function POST() {
  let ok = 0
  for (const p of EXTRA_POSTS) {
    await q(
      `insert into postings (slug, title, excerpt, body) values ($1,$2,$3,$4)
       on conflict (slug) do update set title = excluded.title, excerpt = excluded.excerpt, body = excluded.body`,
      [p.slug, p.title, p.excerpt, p.body],
    )
    ok += 1
  }
  const [row] = await q<{ c: string }>(`select count(*)::int as c from postings where is_published = true`)
  return Response.json({ synced: ok, total: Number(row?.c ?? 0) })
}

export async function GET() {
  return Response.json({ hint: 'POST на этот адрес перезаливает статьи журнала' }, { status: 405 })
}
