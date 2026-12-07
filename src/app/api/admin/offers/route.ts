import { NextResponse } from 'next/server'
import { q, q1, tx } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (d: unknown, s = 200) => NextResponse.json(d, { status: s })

/**
 * Сохранение партнёрской ссылки оффера: обновляет offers.landing_url и url_original
 * у всех вакансий этого оффера. Пустая ссылка — оффер выключается.
 */
export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Некорректный запрос' }, 400)
  }

  const id = Number(body?.id)
  const url = String(body?.url || '').trim()
  const active = body?.is_active !== false

  if (!id) return json({ error: 'Не указан оффер' }, 400)
  if (url && !/^https?:\/\//i.test(url)) return json({ error: 'Ссылка должна начинаться с http:// или https://' }, 400)

  const offer = await q1<{ id: number; provider_code: string; external_id: string }>(
    `select id, provider_code, external_id from offers where id = $1`,
    [id],
  )
  if (!offer) return json({ error: 'Оффер не найден' }, 404)

  const landing = url || 'https://pampadu.ru/hr-offers/'

  await tx(async (c) => {
    await c.query(`update offers set landing_url = $1, is_active = $2 where id = $3`, [landing, active && Boolean(url), id])
    await c.query(
      `update vacancies set url_original = $1, updated_at = now()
       where provider_code = $2 and external_id = 'partner:' || $2 || ':' || $3`,
      [landing, offer.provider_code, offer.external_id],
    )
  })

  return json({ ok: true, landing, is_active: active && Boolean(url) })
}
