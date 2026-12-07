/**
 * Каталог реальных HR-офферов Pampadu: создаёт город «Россия», офферы и вакансии.
 * Ссылки по умолчанию ведут на каталог Pampadu; свои партнёрские ссылки вставляются
 * в админке: /admin/offers — после этого вакансии начинают вести на ваш трекинг.
 *
 * Запуск: npm run offers:pampadu
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ensureSchema, q, exec } from '../src/lib/db.ts'
import { importOffers, normalizeOffer } from '../src/lib/offers.ts'
import { prepositional } from '../src/lib/cities.ts'

interface CatalogOffer {
  id: string
  title: string
  company: string
  geo: string
  payout: number
  url: string
  description: string
}

await ensureSchema()

// Страна как «город» — для вакансий, которые действуют по всей России.
await exec(
  `insert into cities (name, slug, prepositional, region) values ('Россия','rossiya',$1,'Россия')
   on conflict (slug) do nothing`,
  [prepositional('Россия')],
)

const file = join(process.cwd(), 'data/pampadu-offers.json')
const offers: CatalogOffer[] = JSON.parse(readFileSync(file, 'utf8'))

const normalized = offers.flatMap((o) =>
  normalizeOffer(
    {
      id: o.id,
      name: o.title,
      advertiser: o.company,
      geo: o.geo,
      description: o.description,
      link: o.url,
      payout: o.payout,
    },
    'pampadu',
  ),
)

const stats = await importOffers(normalized)
console.log(`Офферов в каталоге: ${offers.length}. Вакансий создано: ${stats.vacanciesInserted}, обновлено: ${stats.vacanciesUpdated}`)
if (stats.skipped.length) console.log('Пропущено:', stats.skipped.length)

const rows = await q(`select o.title, o.landing_url, o.is_active from offers o order by o.payout desc`)
for (const r of rows) console.log(' -', r.title, '→', r.landing_url)
process.exit(0)
