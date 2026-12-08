import { q, ensureSchema } from '../src/lib/db.ts'
await ensureSchema()
const rows = await q<{ id: number; source: string; status: string; title: string; url: string | null }>(
  `select id, source, status, title, left(coalesce(url_original,''), 60) as url from vacancies order by id`)
for (const r of rows) console.log(r.id, r.source, r.status, '|', r.title.slice(0,40), '|', r.url)
process.exit(0)
