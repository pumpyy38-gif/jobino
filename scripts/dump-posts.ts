/** Печатает SQL для вставки статей журнала (без подключения к базе). */
import { EXTRA_POSTS } from './posts-extra.ts'

const esc = (s: string) => s.replace(/'/g, "''")

const rows = EXTRA_POSTS.map(
  (p) =>
    `insert into postings (slug, title, excerpt, body) values ('${esc(p.slug)}', '${esc(p.title)}', '${esc(
      p.excerpt,
    )}', '${esc(p.body)}')\non conflict (slug) do update set title = excluded.title, excerpt = excluded.excerpt, body = excluded.body;`,
)

console.log('begin;')
console.log(rows.join('\n'))
console.log('commit;')
