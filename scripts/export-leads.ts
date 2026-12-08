/**
 * SQL-дамп вакансий Leads.su для прода.
 * Запуск: npx tsx scripts/export-leads.ts > data/leads.sql
 */
import { q, ensureSchema } from '../src/lib/db.ts'

await ensureSchema()

const rows = await q<{
  external_id: string
  title: string
  description: string
  city_slug: string | null
  profession_slug: string | null
  company_slug: string | null
  salary_from: number | null
  salary_to: number | null
  salary_period: string
  schedule: string | null
  employment: string | null
  is_remote: boolean
  status: string
  url_original: string | null
  image_url: string | null
  content_hash: string
  published_at: string
}>(
  `select v.external_id, v.title, v.description,
          ci.slug as city_slug, p.slug as profession_slug, c.slug as company_slug,
          v.salary_from, v.salary_to, v.salary_period, v.schedule, v.employment, v.is_remote, v.status,
          v.url_original, v.image_url, v.content_hash, v.published_at::text as published_at
   from vacancies v
   left join cities ci on ci.id = v.city_id
   left join professions p on p.id = v.profession_id
   left join companies c on c.id = v.company_id
   where v.source = 'leads'
   order by v.external_id`,
)

const companies = await q<{ name: string; slug: string }>(
  `select distinct c.name, c.slug from companies c
   join vacancies v on v.company_id = c.id where v.source = 'leads' order by c.slug`,
)

const esc = (v: string | null) => (v === null ? 'null' : `'${v.replace(/'/g, "''")}'`)
const num = (v: number | null) => (v === null ? 'null' : String(v))
const out: string[] = ['begin;']

for (const c of companies) {
  out.push(
    `insert into companies (name, slug) values (${esc(c.name)}, ${esc(c.slug)}) ` +
      `on conflict (slug) do update set name = excluded.name;`,
  )
}

for (const r of rows) {
  out.push(`insert into vacancies
    (source, external_id, provider_code, title, description, city_id, profession_id, company_id,
     salary_from, salary_to, salary_period, schedule, employment, is_remote,
     published_at, expires_at, status, url_original, image_url, tags, content_hash, search_tsv)
   values ('leads', ${esc(r.external_id)}, 'leads', ${esc(r.title)}, ${esc(r.description)},
     (select id from cities where slug = ${esc(r.city_slug)}),
     (select id from professions where slug = ${esc(r.profession_slug)}),
     (select id from companies where slug = ${esc(r.company_slug)}),
     ${num(r.salary_from)}, ${num(r.salary_to)}, ${esc(r.salary_period)}, ${esc(r.schedule)},
     ${esc(r.employment)}, ${r.is_remote ? 'true' : 'false'},
     ${esc(r.published_at)}::timestamptz, now() + interval '60 days',
     ${esc(r.status)}, ${esc(r.url_original)}, ${esc(r.image_url)}, '{}'::text[], ${esc(r.content_hash)},
     to_tsvector('russian', ${esc(`${r.title} ${r.description}`)}))
   on conflict (source, external_id) do update set
     title = excluded.title, description = excluded.description, city_id = excluded.city_id,
     profession_id = excluded.profession_id, company_id = excluded.company_id,
     salary_from = excluded.salary_from, salary_to = excluded.salary_to,
     salary_period = excluded.salary_period, schedule = excluded.schedule,
     employment = excluded.employment, is_remote = excluded.is_remote,
     status = excluded.status, url_original = excluded.url_original,
     image_url = excluded.image_url, content_hash = excluded.content_hash,
     search_tsv = excluded.search_tsv, updated_at = now();`)
}

out.push('commit;')
console.log(out.join('\n'))
process.exit(0)
