/** Удаляет демо-офферы и вакансии с example.com. Запуск: npx tsx scripts/cleanup-demo.ts */
import { q, exec, ensureSchema } from '../src/lib/db.ts'
import { recomputeStats } from '../src/lib/stats.ts'

await ensureSchema()
await exec(`delete from vacancies where url_original like '%example.com%'`)
await exec(`delete from offers where landing_url like '%example.com%'`)
await recomputeStats()
const rows = await q(`select
  (select count(*)::int from vacancies where status='active') as vacancies,
  (select count(*)::int from offers) as offers,
  (select count(*)::int from cities where vacancies_count > 0) as cities`)
console.log(rows[0])
process.exit(0)
