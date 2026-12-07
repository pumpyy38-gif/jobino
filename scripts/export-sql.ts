/**
 * Экспорт данных из локальной базы в SQL для переноса на прод.
 * Запуск (при остановленном сервере — PGlite однопроцессный):
 *   npx tsx scripts/export-sql.ts > data/jobino-seed.sql
 */
import { q, ensureSchema } from '../src/lib/db.ts'

// Таблицы с контентом. Персональные данные (leads, clicks, employer_requests) не экспортируем.
const TABLES = ['cities', 'professions', 'companies', 'vacancies', 'offers', 'salary_stats', 'postings'] as const

const esc = (v: unknown): string => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (v instanceof Date) return `'${v.toISOString()}'`
  if (Array.isArray(v)) return `'{${v.map((x) => `"${String(x).replace(/"/g, '\\"')}"`).join(',')}}'`
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`
  return `'${String(v).replace(/'/g, "''")}'`
}

await ensureSchema()

const out: string[] = []
out.push('-- JOBINO: данные из локальной базы')
out.push('-- psql -U rr -d rabota -f jobino-seed.sql')
out.push('begin;')

for (const table of TABLES) {
  const rows = await q<Record<string, unknown>>(`select * from ${table}`)
  if (!rows.length) {
    out.push(`-- ${table}: пусто`)
    continue
  }
  const cols = Object.keys(rows[0])
  out.push(`-- ${table}: ${rows.length}`)
  out.push(`delete from ${table};`)
  const values = rows
    .map((r) => `(${cols.map((c) => esc(r[c])).join(', ')})`)
    .join(',\n  ')
  out.push(`insert into ${table} (${cols.map((c) => `"${c}"`).join(', ')}) values\n  ${values};`)
  // id-последовательности после ручных id
  out.push(
    `select setval(pg_get_serial_sequence('${table}', 'id'), coalesce((select max(id) from ${table}), 1));`,
  )
}

out.push('commit;')
console.log(out.join('\n'))
process.exit(0)
