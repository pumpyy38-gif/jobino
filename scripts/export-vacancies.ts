/**
 * Экспорт вакансий в SQL (для восстановления на проде).
 *   npx tsx scripts/export-vacancies.ts > data/vacancies.sql
 */
import { q, ensureSchema } from '../src/lib/db.ts'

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
const rows = await q<Record<string, unknown>>(
  `select v.* from vacancies v where v.status = 'active' order by v.id`,
)
if (!rows.length) {
  console.error('нет активных вакансий')
  process.exit(1)
}

const cols = Object.keys(rows[0]).filter((c) => c !== 'search_tsv')
const values = rows
  .map((r) => `(${cols.map((c) => (c === 'tags' ? esc(r[c]) : esc(r[c]))).join(', ')})`)
  .join(',\n')

const sql = `-- вакансии из локальной базы: ${rows.length}
insert into vacancies (${cols.map((c) => `"${c}"`).join(', ')})
values
${values}
on conflict (id) do update set
${cols.filter((c) => c !== 'id').map((c) => `  "${c}" = excluded."${c}"`).join(',\n')};
select setval(pg_get_serial_sequence('vacancies', 'id'), coalesce((select max(id) from vacancies), 1));
`
console.log(sql)
process.exit(0)
