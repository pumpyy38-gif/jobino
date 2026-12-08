/**
 * Импорт вакансий из партнёрского кабинета Pampadu.
 *
 * Данные лежат в data/pampadu-feed.json — их собирает агент из кабинета
 * (каталог «Вакансии» → карточка оффера → «Открыть лендинг» отдаёт
 * трекинговую ссылку trk.ppdu.ru с erid). Скрипт только раскладывает
 * их в базу: компании, города, профессии, вакансии с партнёрской ссылкой.
 *
 * Запуск: npx tsx scripts/import-pampadu.ts   (сервер предварительно остановить)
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
  payout: number
  description: string
  url: string
}

const feed: FeedItem[] = JSON.parse(readFileSync('data/pampadu-feed.json', 'utf-8'))

await ensureSchema()

const companyIds = new Map<string, number>()
const cityIds = new Map<string, number>()
const professionIds = new Map<string, number>()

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

async function cityId(slug: string): Promise<number> {
  const cached = cityIds.get(slug)
  if (cached) return cached
  const row = await q1<{ id: number }>(`select id from cities where slug = $1`, [slug])
  if (!row) throw new Error(`нет города ${slug}`)
  cityIds.set(slug, row.id)
  return row.id
}

async function professionId(slug: string): Promise<number | null> {
  if (professionIds.has(slug)) return professionIds.get(slug)!
  const row = await q1<{ id: number }>(`select id from professions where slug = $1`, [slug])
  const id = row?.id ?? null
  if (id) professionIds.set(slug, id)
  return id
}

let created = 0
let updated = 0

for (const item of feed) {
  const cid = await companyId(item)
  const city = await cityId(item.city)
  const prof = await professionId(item.profession)
  const hash = createHash('sha1')
    .update(`${item.title}|${item.company}|${item.city}|${item.description.slice(0, 120)}`)
    .digest('hex')

  const exists = await q1<{ id: number }>(
    `select id from vacancies where source = 'pampadu' and external_id = $1`,
    [item.oid],
  )

  if (exists) {
    await exec(
      `update vacancies set
         title = $2, description = $3, city_id = $4, profession_id = $5, company_id = $6,
         schedule = $7, url_original = $8, status = 'active', provider_code = 'pampadu',
         content_hash = $9, search_tsv = to_tsvector('russian', $10),
         expires_at = now() + interval '60 days', updated_at = now()
       where id = $1`,
      [exists.id, item.title, item.description, city, prof, cid, item.schedule, item.url, hash,
       `${item.title} ${item.company} ${item.description}`],
    )
    updated++
  } else {
    await exec(
      `insert into vacancies
         (source, external_id, provider_code, title, description, city_id, profession_id, company_id,
          salary_from, salary_to, salary_period, schedule, employment, is_remote,
          published_at, expires_at, status, url_original, tags, content_hash, search_tsv)
       values ('pampadu', $1, 'pampadu', $2, $3, $4, $5, $6, null, null, 'month', $7,
               'Полная занятость', false, now(), now() + interval '60 days', 'active', $8,
               '{}'::text[], $9, to_tsvector('russian', $10))`,
      [item.oid, item.title, item.description, city, prof, cid, item.schedule, item.url, hash,
       `${item.title} ${item.company} ${item.description}`],
    )
    created++
  }
}

// Старые демо-вакансии из прошлого сида — гасим, чтобы не висели без ссылок
const stale = await exec(
  `update vacancies set status = 'removed', updated_at = now()
   where source in ('partner', 'pampadu')
     and external_id <> all($1::text[])
     and status = 'active'`,
  [feed.map((f) => f.oid)],
)

await recomputeStats()
console.log(`Создано: ${created}, обновлено: ${updated}, скрыто старых: ${stale ?? 0}`)
process.exit(0)
