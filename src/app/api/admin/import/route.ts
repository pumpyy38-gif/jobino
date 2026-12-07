import { NextResponse } from 'next/server'
import { importFeedUrl, importOffers, normalizeOffer, extractOffers } from '@/lib/offers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (data: unknown, status = 200) => NextResponse.json(data, { status })

/** Импорт партнёрского фида из админки: по URL или вставкой JSON. */
export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Некорректный запрос' }, 400)
  }

  const provider = String(body?.provider || 'pampadu')
  if (!['pampadu', 'leads', 'workle', 'direct'].includes(provider)) return json({ error: 'Неизвестная партнёрская программа' }, 400)

  if (body?.url) {
    const stats = await importFeedUrl(String(body.url), provider)
    if (stats.error) return json({ error: stats.error }, 400)
    return json({ ok: true, ...stats })
  }

  if (body?.json) {
    let parsed: any
    try {
      parsed = typeof body.json === 'string' ? JSON.parse(body.json) : body.json
    } catch {
      return json({ error: 'JSON не разбирается' }, 400)
    }
    const rows = extractOffers(parsed)
    if (!rows.length) return json({ error: 'В JSON не нашлось массива офферов' }, 400)
    const normalized = rows.flatMap((r: any) => normalizeOffer(r, provider))
    const stats = await importOffers(normalized)
    return json({ ok: true, ...stats })
  }

  return json({ error: 'Укажите URL фида или JSON' }, 400)
}
