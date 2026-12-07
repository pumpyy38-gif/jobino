import { NextResponse } from 'next/server'
import { q, q1 } from '@/lib/db'
import { clientIp, encryptPhone, hashIp, hashPhone, normalizePhone } from '@/lib/security'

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

  // Honeypot: скрытое поле заполняют только боты — отвечаем «успехом» и ничего не пишем.
  if (body?.company_site) return json({ ok: true })

  const name = String(body?.name || '').trim().slice(0, 60)
  const phone = normalizePhone(body?.phone)
  const cityName = String(body?.city || '').trim().slice(0, 60)
  const vacancyId = body?.vacancyId ? String(body.vacancyId).replace(/\D/g, '') : null

  if (name.length < 2) return json({ error: 'Укажите имя — как к вам обращаться' }, 400)
  if (!phone) return json({ error: 'Проверьте номер телефона: нужен российский номер из 11 цифр' }, 400)
  if (body?.consent !== true) return json({ error: 'Без согласия на обработку данных отклик отправить нельзя' }, 400)

  const ip = clientIp(req)
  const ipHash = hashIp(ip)

  // Антифрод: не больше 5 анкет с одного IP в час.
  const hourAgo = new Date(Date.now() - 3600_000)
  const flood = await q1<{ c: string }>(`select count(*) as c from leads where ip_hash = $1 and created_at > $2`, [ipHash, hourAgo])
  if (Number(flood?.c ?? 0) >= 5) {
    return json({ error: 'Слишком много заявок с одного адреса. Попробуйте через час или позвоните работодателю напрямую.' }, 429)
  }

  const phoneHash = hashPhone(phone)
  const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000)
  const dup = await q1<{ id: string }>(
    `select id from leads where phone_hash = $1 and created_at > $2 order by created_at desc limit 1`,
    [phoneHash, threeDaysAgo],
  )
  if (dup) {
    return json({ error: 'С этого номера уже есть отклик за последние три дня. Работодатель свяжется с вами.' }, 409)
  }

  let cityId: number | null = null
  if (vacancyId) {
    const v = await q1<{ city_id: number }>(`select city_id from vacancies where id = $1`, [vacancyId])
    cityId = v?.city_id ?? null
  } else if (cityName) {
    const c = await q1<{ id: number }>(`select id from cities where lower(name) = lower($1) limit 1`, [cityName])
    cityId = c?.id ?? null
  }

  const clickId = `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

  await q(
    `insert into leads (click_id, vacancy_id, city_id, name, phone_hash, phone_enc, ip_hash, status, payout, consent)
     values ($1,$2,$3,$4,$5,$6,$7,'new',0,true)`,
    [clickId, vacancyId || null, cityId, name, phoneHash, encryptPhone(phone), ipHash],
  )

  await q(`insert into events (type, path, vacancy_id) values ('lead_sent', $1, $2)`, [`/vacancy/${vacancyId || ''}`, vacancyId || null])

  return json({ ok: true, leadId: clickId }, 201)
}
