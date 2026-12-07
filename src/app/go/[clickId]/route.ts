import { NextResponse } from 'next/server'
import { q1, q } from '@/lib/db'
import { provider } from '@/lib/providers'
import { clientIp, hashIp, sha256 } from '@/lib/security'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Редирект через свой домен: /go/v123 (партнёрская вакансия 123) или /go/<clickId>.
 * Фиксируем клик до редиректа, ставим cookie cid, ведём на лендинг партнёра с subid.
 */
export async function GET(req: Request, ctx: { params: Promise<{ clickId: string }> }) {
  const { clickId: raw } = await ctx.params
  const url = new URL(req.url)
  const ipHash = hashIp(clientIp(req))
  const uaHash = sha256(req.headers.get('user-agent') || '')
  const referrer = req.headers.get('referer') || null
  const utm = Object.fromEntries([...url.searchParams.entries()].filter(([k]) => k.startsWith('utm_')))

  let vacancyId: string | null = null
  let citySlug: string | null = null
  let profSlug: string | null = null
  let clickId = raw

  let vacancyLanding = ''
  let vacancyProvider = ''

  // Поддерживаем и /go/v123, и короткий /go/123 (и go.jobino.ru/123)
  if (/^v\d+$/.test(raw) || /^\d+$/.test(raw)) {
    vacancyId = raw.replace(/^v/, '')
    const v = await q1<{ city_slug: string; prof_slug: string | null; provider_code: string | null; url_original: string | null }>(
      `select ci.slug as city_slug, p.slug as prof_slug, v.provider_code, v.url_original
       from vacancies v left join cities ci on ci.id = v.city_id left join professions p on p.id = v.profession_id
       where v.id = $1`,
      [vacancyId],
    )
    if (!v) return NextResponse.redirect(new URL('/poisk', url.origin), 302)
    citySlug = v.city_slug
    profSlug = v.prof_slug
    vacancyLanding = v.url_original || ''
    vacancyProvider = v.provider_code || ''
    clickId = crypto.randomUUID()
    await q(
      `insert into clicks (id, vacancy_id, path, ip_hash, ua_hash, referrer, utm) values ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [clickId, vacancyId, url.pathname, ipHash, uaHash, referrer, JSON.stringify(utm)],
    )
  }

  const offer = await q1<{ id: number; provider_code: string; landing_url: string; external_id: string; title: string; payout: string }>(
    `select id, provider_code, landing_url, external_id, title, payout from offers
     where is_active = true
       and ($1::text is null or city_slug is null or city_slug = $1)
       and ($2::text is null or profession_slug is null or profession_slug = $2)
     order by (city_slug is not null) desc, (profession_slug is not null) desc, payout desc
     limit 1`,
    [citySlug, profSlug],
  )

  let target: string

  // Партнёрская вакансия: ведём на её лендинг (своя ссылка из админки) с subid.
  if (vacancyLanding && vacancyProvider) {
    const p = provider(vacancyProvider)
    target = p
      ? p.buildTrackingUrl(
          {
            providerCode: vacancyProvider,
            externalId: vacancyId || clickId,
            title: '',
            payout: 0,
            payoutType: 'lead',
            landingUrl: vacancyLanding,
            citySlug,
            professionSlug: profSlug,
          },
          clickId,
        )
      : vacancyLanding
    const res = NextResponse.redirect(target, 302)
    res.cookies.set('cid', clickId, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  if (offer) {
    const p = provider(offer.provider_code)
    target = p
      ? p.buildTrackingUrl(
          {
            providerCode: offer.provider_code,
            externalId: offer.external_id,
            title: offer.title,
            payout: Number(offer.payout),
            payoutType: 'lead',
            landingUrl: offer.landing_url,
            citySlug,
            professionSlug: profSlug,
          },
          clickId,
        )
      : offer.landing_url
    await q(`update clicks set offer_id = $1, provider_code = $2 where id = $3`, [offer.id, offer.provider_code, clickId])
  } else {
    // Оффера нет — не показываем битую ссылку, ведём на карточку вакансии.
    target = vacancyId && citySlug ? `/${citySlug}/vacancy/${vacancyId}` : '/poisk'
  }

  const res = NextResponse.redirect(target.startsWith('http') ? target : new URL(target, url.origin), 302)
  res.cookies.set('cid', clickId, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
