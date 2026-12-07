import { NextResponse } from 'next/server'
import { q } from '@/lib/db'
import { clientIp, hashIp, normalizePhone } from '@/lib/security'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (data: unknown, status = 200) => NextResponse.json(data, { status })

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Некорректный запрос' }, 400)
  }

  const name = String(body?.contact_name || '').trim().slice(0, 60)
  const phone = normalizePhone(body?.phone)
  const email = String(body?.email || '').trim().slice(0, 120)
  const company = String(body?.company || '').trim().slice(0, 120)
  const city = String(body?.city || '').trim().slice(0, 60)
  const message = String(body?.message || '').trim().slice(0, 1000)

  if (name.length < 2) return json({ error: 'Укажите контактное лицо' }, 400)
  if (!phone) return json({ error: 'Проверьте номер телефона' }, 400)
  if (email && !/^[^@\s]+@[^@\s]+\.[a-zа-я]{2,}$/i.test(email)) return json({ error: 'Проверьте e-mail' }, 400)

  const ipHash = hashIp(clientIp(req))
  const flood = await q(
    `select 1 from employer_requests where phone = $1 and created_at > now() - interval '1 hour'`,
    [phone],
  )
  if (flood.length) return json({ error: 'Заявка с этого номера уже отправлена. Мы свяжемся с вами.' }, 429)

  await q(
    `insert into employer_requests (company, contact_name, phone, email, city, message, ip_hash)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [company || null, name, phone, email || null, city || null, message || null, ipHash],
  ).catch(async () => {
    await q(
      `insert into employer_requests (company, contact_name, phone, email, city, message)
       values ($1,$2,$3,$4,$5,$6)`,
      [company || null, name, phone, email || null, city || null, message || null],
    )
  })

  return json({ ok: true }, 201)
}
