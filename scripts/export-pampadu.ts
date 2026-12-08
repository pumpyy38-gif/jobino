/**
 * Дамп вакансий Pampadu и связанных компаний в SQL для прода.
 * Запуск: npx tsx scripts/export-pampadu.ts > data/pampadu.sql
 */
import { q, ensureSchema } from '../src/lib/db.ts'

await ensureSchema()

const rows = await q<{
  source: string; external_id: string; provider_code: string; title: string; description: string
  city_id: number | null; profession_id: number | null; company_slug: string | null
  schedule: string | null; status: string; url_original: string | null; content_hash: string
  search_tsv_text: string; published_at: string; expires_at: string | null
}>(
  `select v.source, v.external_id, v.provider_code, v.title, v.description, v.city_id, v.profession_id,
          c.slug as company_slug, v.schedule, v.status, v.url_original, v.content_hash,
          coalesce(v.description, '') as search_tsv_text,
          v.published_at::text as published_at, v.expires_at::text as expires_at
   from vacancies v left join companies c on c.id = v.company_id
   where v.source = 'pampadu' order by v.external_id`,
)

const companies = await q<{ id: number; name: string; slug: string }>(
  `select distinct c.id, c.name, c.slug from companies c
   join vacancies v on v.company_id = c.id where v.source = 'pampadu' order by c.id`,
)

const esc = (v: string | null) => (v === null ? 'null' : `'${v.replace(/'/g, "''")}'`)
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
     published_at, expires_at, status, url_original, tags, content_hash, search_tsv)
   values ('pampadu', ${esc(r.external_id)}, 'pampadu', ${esc(r.title)}, ${esc(r.description)},
     ${r.city_id}, ${r.profession_id},
     (select id from companies where slug = ${esc(r.company_slug)}),
     null, null, 'month', ${esc(r.schedule)}, 'Полная занятость', false,
     ${esc(r.published_at)}::timestamptz, ${r.expires_at ? `${esc(r.expires_at)}::timestamptz` : 'now() + interval \'60 days\''},
     ${esc(r.status)}, ${esc(r.url_original)}, '{}'::text[], ${esc(r.content_hash)},
     to_tsvector('russian', ${esc(`${r.title} ${r.description}`)}))
   on conflict (source, external_id) do update set
     title = excluded.title, description = excluded.description, city_id = excluded.city_id,
     profession_id = excluded.profession_id, company_id = excluded.company_id,
     schedule = excluded.schedule, status = excluded.status, url_original = excluded.url_original,
     content_hash = excluded.content_hash, search_tsv = excluded.search_tsv, updated_at = now();`)
}

out.push(`update vacancies set status = 'removed', updated_at = now()
  where source in ('partner') and status = 'active';`)
out.push('commit;')
console.log(out.join('\n'))
process.exit(0)
