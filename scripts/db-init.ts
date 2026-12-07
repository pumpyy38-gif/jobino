/** Создаёт схему и наполняет справочники. Запуск: npm run db:init */
import { ensureSchema, q, exec } from '../src/lib/db.ts'
import { PROFESSIONS } from '../src/lib/professions.ts'

await ensureSchema()

const POPULAR = ['kurier', 'prodavec', 'voditel', 'gruzchik', 'povar', 'slesar', 'svarshchik', 'medsestra', 'okhrannik', 'uborshchitsa', 'kladovshchik', 'elektrik']
for (const p of PROFESSIONS) {
  await exec(
    `insert into professions (name, slug, synonyms, category, is_popular)
     values ($1,$2,$3,$4,$5)
     on conflict (slug) do update set name = excluded.name, category = excluded.category, is_popular = excluded.is_popular`,
    [p.name, p.slug, `{${p.patterns.join(',')}}`, p.category, POPULAR.includes(p.slug)],
  )
}
await exec(`insert into professions (name, slug, synonyms, category) values ('Разные вакансии','raznoe','{}','other') on conflict (slug) do nothing`)

const rows = await q(`select
  (select count(*) from professions) as professions,
  (select count(*) from cities) as cities,
  (select count(*) from vacancies) as vacancies,
  (select count(*) from postings) as posts`)
console.log('Схема готова:', rows[0])
process.exit(0)
