/**
 * Обслуживание данных: пересчёт счётчиков, медиан и перетегирование вакансий.
 * Запуск: npm run recompute
 */
import { q, ensureSchema } from '../src/lib/db.ts'
import { retagAll, recomputeStats } from '../src/lib/stats.ts'

await ensureSchema()

const retag = await retagAll()
console.log(`Перетегировано: ${retag.changed} из ${retag.total}`)

await recomputeStats()

const stats = await q(`select
  (select count(*) from vacancies where status='active') as vacancies,
  (select count(*) from cities where vacancies_count > 0) as cities,
  (select count(*) from salary_stats) as salary_rows`)
console.log('Готово:', stats[0])
process.exit(0)
