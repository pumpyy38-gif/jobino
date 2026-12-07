/**
 * Партнёрские фиды: Pampadu, Leads.su и любой другой источник в JSON.
 *
 * Сайт показывает только партнёрские вакансии. Формат фида гибкий: разбираем и
 * наш канонический вид, и выгрузки CPA-сетей (name/id/link/payout/geo/...).
 */
import { createHash } from 'node:crypto'
import { q, q1, tx } from './db'
import { matchProfession } from './professions'
import { normalizeCityName, prepositional } from './cities'
import { slugify, plainText, normalizeText } from './text'
import { buildTags } from './tags'
import { recomputeStats } from './stats'

export const PROVIDER_TITLES: Record<string, string> = {
  pampadu: 'Pampadu',
  leads: 'Leads',
  workle: 'Workle',
  direct: 'Работодатель',
}

export interface NormalizedOffer {
  providerCode: string
  externalId: string
  title: string
  company: string
  city: string
  description: string
  url: string
  payout: number
  salaryFrom: number | null
  salaryTo: number | null
  salaryPeriod: string
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(String(v).replace(/[^\d.]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function pickText(raw: Record<string, any>, keys: string[]): string {
  for (const k of keys) {
    const v = raw[k]
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return ''
}

function pickNum(raw: Record<string, any>, keys: string[]): number | null {
  for (const k of keys) {
    const n = num(raw[k])
    if (n) return n
  }
  return null
}

function pickLink(raw: Record<string, any>): string {
  const candidates = ['link', 'url', 'landing_url', 'landing', 'preview_url', 'site_url']
  for (const k of candidates) {
    const v = raw[k]
    if (typeof v === 'string' && /^https?:\/\//.test(v)) return v
  }
  if (raw.link && typeof raw.link === 'object') {
    for (const v of Object.values(raw.link)) if (typeof v === 'string' && /^https?:\/\//.test(v)) return v
  }
  return ''
}

function pickCities(raw: Record<string, any>): string[] {
  const out: string[] = []
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) {
      for (const part of v.split(/[,;/]/)) if (part.trim()) out.push(part.trim())
    }
  }
  push(raw.city)
  push(raw.geo)
  push(raw.region)
  push(raw.regions)
  if (Array.isArray(raw.geo)) for (const g of raw.geo) push(typeof g === 'string' ? g : g?.name)
  if (Array.isArray(raw.cities)) for (const g of raw.cities) push(typeof g === 'string' ? g : g?.name)
  return [...new Set(out)]
}

/** Один оффер фида → 0..N нормализованных вакансий (по одной на город). */
export function normalizeOffer(raw: Record<string, any>, providerCode: string): NormalizedOffer[] {
  const title = plainText(pickText(raw, ['name', 'title', 'offer_name', 'job-name', 'vacancy']))
  const externalId = String(raw.id ?? raw.offer_id ?? raw.code ?? raw.offerId ?? '').slice(0, 80)
  if (!title || !externalId) return []

  const url = pickLink(raw)
  if (!url) return []

  const company =
    plainText(pickText(raw, ['advertiser', 'company', 'brand', 'advertiser_name'])) ||
    `Партнёрская программа ${PROVIDER_TITLES[providerCode] || providerCode}`

  const description =
    plainText(pickText(raw, ['description', 'duty', 'desc', 'short_description'])) ||
    `Партнёрское предложение ${PROVIDER_TITLES[providerCode] || providerCode}. Профессия: ${title}. График, условия и оплату уточняйте при отклике — отклик бесплатный.`

  const payout = pickNum(raw, ['payout', 'rate', 'reward', 'payment', 'cpa']) || 0
  const salaryFrom = pickNum(raw, ['salary_from', 'salary_min', 'salaryFrom'])
  const salaryTo = pickNum(raw, ['salary_to', 'salary_max', 'salaryTo'])
  const periodRaw = pickText(raw, ['salary_period', 'period']).toLowerCase()
  const salaryPeriod = /час|hour/.test(periodRaw) ? 'hour' : /смен|shift/.test(periodRaw) ? 'shift' : 'month'

  const cities = pickCities(raw)
  if (!cities.length) return []

  return cities.slice(0, 40).map((city) => ({
    providerCode,
    externalId: `${externalId}:${slugify(city)}`,
    title,
    company,
    city: normalizeCityName(city),
    description,
    url,
    payout,
    salaryFrom,
    salaryTo,
    salaryPeriod,
  }))
}

export interface ImportStats {
  offers: number
  vacanciesInserted: number
  vacanciesUpdated: number
  skipped: string[]
}

const hash = (s: string) => createHash('sha1').update(s).digest('hex')

export async function importOffers(normalized: NormalizedOffer[]): Promise<ImportStats> {
  const stats: ImportStats = { offers: normalized.length, vacanciesInserted: 0, vacanciesUpdated: 0, skipped: [] }

  const profIds = new Map<string, number>()
  for (const r of await q<{ id: number; slug: string }>(`select id, slug from professions`)) profIds.set(r.slug, Number(r.id))
  const cityIds = new Map<string, number>()
  for (const r of await q<{ id: number; slug: string }>(`select id, slug from cities`)) cityIds.set(r.slug, Number(r.id))
  const companyIds = new Map<string, number>()
  for (const r of await q<{ id: number; slug: string }>(`select id, slug from companies`)) companyIds.set(r.slug, Number(r.id))

  await tx(async (c) => {
    for (const o of normalized) {
      if (!o.city) { stats.skipped.push(`нет города: ${o.title}`); continue }

      const citySlug = slugify(o.city)
      let cityId = cityIds.get(citySlug)
      if (!cityId) {
        const r = await c.query<{ id: number }>(
          `insert into cities (name, slug, prepositional) values ($1,$2,$3)
           on conflict (slug) do update set name = excluded.name returning id`,
          [o.city, citySlug, prepositional(o.city)],
        )
        cityId = Number(r.rows[0].id)
        cityIds.set(citySlug, cityId)
      }

      const prof = matchProfession(o.title)
      const professionId = profIds.get(prof ? prof.slug : 'raznoe') ?? profIds.get('raznoe')!

      const companySlug = slugify(o.company).slice(0, 48) + '-' + hash(o.company).slice(0, 6)
      let companyId = companyIds.get(companySlug)
      if (!companyId) {
        const r = await c.query<{ id: number }>(
          `insert into companies (name, slug) values ($1,$2) on conflict (slug) do update set name = excluded.name returning id`,
          [o.company.slice(0, 200), companySlug],
        )
        companyId = Number(r.rows[0].id)
        companyIds.set(companySlug, companyId)
      }

      const offerRow = await c.query<{ id: number }>(
        `insert into offers (provider_code, external_id, title, city_slug, payout, payout_type, landing_url, is_active, raw_json)
         values ($1,$2,$3,$4,$5,'lead',$6,true,$7::jsonb)
         on conflict (provider_code, external_id) do update set
           title = excluded.title, city_slug = excluded.city_slug, payout = excluded.payout,
           landing_url = excluded.landing_url, is_active = true
         returning id`,
        [o.providerCode, o.externalId, o.title, citySlug, o.payout, o.url, JSON.stringify({ source: 'feed' })],
      )
      const offerId = Number(offerRow.rows[0].id)

      const tags = buildTags(o.title, o.description, o.salaryPeriod)
      const published = new Date()
      const expires = new Date(Date.now() + 30 * 86_400_000)
      const contentHash = hash(`${normalizeText(o.title)}|${o.company}|${o.city}|${o.salaryFrom}|${o.salaryTo}`)

      const res = await c.query<{ inserted: boolean }>(
        `insert into vacancies
          (source, external_id, provider_code, title, description, city_id, profession_id, company_id,
           salary_from, salary_to, salary_period, experience, employment, is_remote,
           published_at, expires_at, status, url_original, tags, raw_json, content_hash, search_tsv)
         values ('partner',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,null,'Полная занятость',false,
                 $11,$12,'active',$13,$14::text[],$15::jsonb,$16,to_tsvector('russian',$17))
         on conflict (source, external_id) do update set
           title = excluded.title, description = excluded.description, city_id = excluded.city_id,
           profession_id = excluded.profession_id, company_id = excluded.company_id,
           salary_from = excluded.salary_from, salary_to = excluded.salary_to,
           salary_period = excluded.salary_period, url_original = excluded.url_original,
           tags = excluded.tags, search_tsv = excluded.search_tsv, updated_at = now()
         returning (xmax = 0) as inserted`,
        [
          `partner:${o.providerCode}:${o.externalId}`,
          o.providerCode,
          o.title.slice(0, 300),
          o.description.slice(0, 4000),
          cityId,
          professionId,
          companyId,
          o.salaryFrom,
          o.salaryTo,
          o.salaryPeriod,
          published,
          expires,
          o.url,
          `{${tags.join(',')}}`,
          JSON.stringify({ offerId, city: o.city }),
          contentHash,
          `${o.title} ${o.description} ${o.company} ${o.city}`,
        ],
      )
      if (res.rows[0].inserted) stats.vacanciesInserted++
      else stats.vacanciesUpdated++
    }
  })

  await recomputeStats()
  return stats
}

/** Достаёт массив офферов из ответа API/файла в любом из частых видов. */
export function extractOffers(json: any): Record<string, any>[] {
  if (Array.isArray(json)) return json
  for (const key of ['offers', 'data', 'items', 'results', 'payload']) {
    if (Array.isArray(json?.[key])) return json[key]
    if (Array.isArray(json?.[key]?.offers)) return json[key].offers
    if (Array.isArray(json?.[key]?.data)) return json[key].data
  }
  return []
}

/** Скачивает фид по URL и импортирует. */
export async function importFeedUrl(url: string, providerCode: string): Promise<ImportStats & { error?: string }> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'RabotaTut/1.0' },
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) return { offers: 0, vacanciesInserted: 0, vacanciesUpdated: 0, skipped: [], error: `HTTP ${res.status}` }
  const json = await res.json()
  const rows = extractOffers(json)
  if (!rows.length) return { offers: 0, vacanciesInserted: 0, vacanciesUpdated: 0, skipped: [], error: 'В фиде нет офферов' }
  const normalized = rows.flatMap((r) => normalizeOffer(r, providerCode))
  return importOffers(normalized)
}

/** Удаляет всё, что пришло не из партнёрских фидов (например, старый импорт открытых данных). */
export async function dropNonPartnerVacancies(): Promise<number> {
  const rows = await q<{ c: string }>(`select count(*)::int as c from vacancies where source <> 'partner'`)
  await tx(async (c) => {
    await c.query(`delete from clicks where vacancy_id in (select id from vacancies where source <> 'partner')`)
    await c.query(`delete from vacancies where source <> 'partner'`)
  })
  await recomputeStats()
  return Number(rows[0]?.c ?? 0)
}
