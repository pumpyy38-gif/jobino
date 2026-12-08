/**
 * Импорт вакансий Leads.su (офферы HR с площадки finvery).
 * Данные: data/leads-feed.json. Ссылки уже содержат aff_id и pltfm_id площадки.
 *
 * Запуск: npx tsx scripts/import-leads.ts   (сервер предварительно остановить)
 */
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { exec, q1, ensureSchema } from '../src/lib/db.ts'
import { recomputeStats } from '../src/lib/stats.ts'

type FeedItem = {
  oid: string
  title: string
  company: string
  company_slug: string
  profession: string
  city: string
  schedule: string
  salary_from: number | null
  salary_to: number | null
  salary_period: string | null
  description: string
  logo?: string | null
  logo_local?: string | null
  url: string
}

const feed: FeedItem[] = JSON.parse(readFileSync('data/leads-feed.json', 'utf-8'))
const PROVIDER = 'leads'

await ensureSchema()

const companyIds = new Map<string, number>()

async function companyId(item: FeedItem): Promise<number> {
  const cached = companyIds.get(item.company_slug)
  if (cached) return cached
  const row = await q1<{ id: number }>(
    `insert into companies (name, slug) values ($1, $2)
     on conflict (slug) do update set name = excluded.name
     returning id`,
    [item.company, item.company_slug],
  )
  companyIds.set(item.company_slug, row!.id)
  return row!.id
}

let created = 0
let updated = 0

for (const item of feed) {
  const cid = await companyId(item)
  const city = await q1<{ id: number }>(`select id from cities where slug = $1`, [item.city])
  const prof = await q1<{ id: number }>(`select id from professions where slug = $1`, [item.profession])
  if (!city) throw new Error(`нет города ${item.city}`)

  const hash = createHash('sha1')
    .update(`${item.title}|${item.company}|${item.city}|${item.description.slice(0, 120)}`)
    .digest('hex')
  const fullText = `${item.title} ${item.company} ${item.description}`
  const image = item.logo_local || null
  const period = item.salary_period || 'month'

  const exists = await q1<{ id: number }>(
    `select id from vacancies where source = $1 and external_id = $2`,
    [PROVIDER, item.oid],
  )

  if (exists) {
    await exec(
      `update vacancies set
         title = $2, description = $3, city_id = $4, profession_id = $5, company_id = $6,
         salary_from = $7, salary_to = $8, salary_period = $9, schedule = $10,
         url_original = $11, image_url = coalesce($12, image_url), status = 'active',
         provider_code = $13, content_hash = $14, search_tsv = to_tsvector('russian', $15),
         expires_at = now() + interval '60 days', updated_at = now()
       where id = $1`,
      [exists.id, item.title, item.description, city.id, prof?.id ?? null, cid,
       item.salary_from, item.salary_to, period, item.schedule,
       item.url, image, PROVIDER, hash, fullText],
    )
    updated++
  } else {
    await exec(
      `insert into vacancies
         (source, external_id, provider_code, title, description, city_id, profession_id, company_id,
          salary_from, salary_to, salary_period, schedule, employment, is_remote,
          published_at, expires_at, status, url_original, image_url, tags, content_hash, search_tsv)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
               now(), now() + interval '60 days', 'active', $15, $16, '{}'::text[], $17,
               to_tsvector('russian', $18))`,
      [PROVIDER, item.oid, PROVIDER, item.title, item.description, city.id, prof?.id ?? null, cid,
       item.salary_from, item.salary_to, period, item.schedule,
       item.schedule === 'Удалённая работа' ? 'Удалённая работа' : 'Полная занятость',
       item.schedule === 'Удалённая работа',
       item.url, image, hash, fullText],
    )
    created++
  }
}

await recomputeStats()
console.log(`Leads.su — создано: ${created}, обновлено: ${updated}, всего: ${feed.length}`)
process.exit(0)
