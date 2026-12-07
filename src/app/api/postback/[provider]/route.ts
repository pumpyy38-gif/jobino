import { NextResponse } from 'next/server'
import { q1, q } from '@/lib/db'
import { provider } from '@/lib/providers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (data: unknown, status = 200) => NextResponse.json(data, { status })

/**
 * Постбэк CPA-сети: /api/postback/<provider>?click_id=...&status=confirmed&payout=400&token=...
 * Идемпотентно: повторный «confirmed» не задваивает выплату.
 */
async function handle(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider: code } = await ctx.params
  const p = provider(code)
  if (!p) return json({ error: 'Неизвестная партнёрская сеть' }, 404)

  const url = new URL(req.url)
  const params: Record<string, string> = Object.fromEntries(url.searchParams.entries())
  if (req.method === 'POST') {
    const ctype = req.headers.get('content-type') || ''
    if (ctype.includes('application/json')) {
      const body = await req.json().catch(() => ({}))
      for (const [k, v] of Object.entries(body || {})) params[k] = String(v)
    } else {
      const form = await req.formData().catch(() => null)
      if (form) for (const [k, v] of form.entries()) params[k] = String(v)
    }
  }

  const token = params.token || req.headers.get('x-postback-token') || ''
  const expected = p.token()
  if (!expected) return json({ error: 'Постбэк для этой сети не настроен' }, 503)
  if (token !== expected) return json({ error: 'Неверная подпись' }, 401)

  const pb = p.parsePostback(params)
  if (!pb) return json({ error: 'В постбэке нет click_id' }, 400)

  const lead = await q1<{ id: string; status: string; payout: string }>(`select id, status, payout from leads where click_id = $1`, [pb.clickId])
  if (!lead) return json({ error: 'Лид не найден' }, 404)

  if (lead.status === 'confirmed' && pb.status === 'confirmed') {
    return json({ ok: true, duplicated: true, payout: Number(lead.payout) })
  }

  await q(
    `update leads set status = $1, payout = $2, postback_json = $3::jsonb, updated_at = now() where id = $4`,
    [pb.status, pb.payout, JSON.stringify(pb.raw), lead.id],
  )
  await q(`insert into events (type, path, provider_code) values ('postback', $1, $2)`, [pb.status, p.code])

  return json({ ok: true, status: pb.status, payout: pb.payout })
}

export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  return handle(req, ctx)
}

export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  return handle(req, ctx)
}
