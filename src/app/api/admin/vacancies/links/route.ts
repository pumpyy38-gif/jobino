import { NextResponse } from 'next/server'
import { q } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (d: unknown, s = 200) => NextResponse.json(d, { status: s })

/** Пакетное сохранение партнёрских ссылок для кнопки «Откликнуться». */
export async function POST(req: Request) {
  let body: { items?: { id: number | string; url: string }[] }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Некорректный запрос' }, 400)
  }

  const items = Array.isArray(body?.items) ? body.items : []
  if (!items.length) return json({ error: 'Нет данных для сохранения' }, 400)

  let saved = 0
  const errors: string[] = []

  for (const item of items) {
    const id = Number(item.id)
    const url = String(item.url || '').trim()
    if (!id) continue
    if (url && !/^https?:\/\//i.test(url)) {
      errors.push(`Вакансия ${id}: ссылка должна начинаться с http:// или https://`)
      continue
    }
    await q(`update vacancies set url_original = $2, updated_at = now() where id = $1`, [id, url || null])
    saved++
  }

  return json({ ok: errors.length === 0, saved, errors })
}
