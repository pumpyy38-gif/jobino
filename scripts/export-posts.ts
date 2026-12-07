import { q, ensureSchema } from '../src/lib/db.ts'
import { writeFileSync } from 'node:fs'

await ensureSchema()
const rows = await q<{ slug: string; title: string; excerpt: string; body: string; is_published: boolean }>(
  `select slug, title, excerpt, body, is_published from postings order by slug`,
)
const esc = (v: string) => `'${v.replace(/'/g, "''")}'`
const values = rows
  .map((r) => `(${esc(r.slug)}, ${esc(r.title)}, ${esc(r.excerpt)}, ${esc(r.body)}, ${r.is_published})`)
  .join(',\n')
const sql = `insert into postings (slug, title, excerpt, body, is_published)
values
${values}
on conflict (slug) do update set
  title = excluded.title,
  excerpt = excluded.excerpt,
  body = excluded.body,
  is_published = excluded.is_published;\n`
writeFileSync('data/posts.sql', sql, 'utf-8')
console.log('статей:', rows.length, '| байт:', sql.length)
process.exit(0)
