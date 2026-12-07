/**
 * Импорт партнёрских фидов. Вакансии на сайте — только из партнёрских программ.
 *
 * Запуск:
 *   npm run offers -- --file data/offers/pampadu.json --provider pampadu
 *   npm run offers -- --url "https://..." --provider leads
 *   npm run offers -- --drop-legacy        # удалить всё, что не из партнёрских фидов
 *   npm run offers -- --all                # взять URL из .env (PAMPADU_FEED_URL, LEADS_FEED_URL)
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ensureSchema, q } from '../src/lib/db.ts'
import { importOffers, importFeedUrl, normalizeOffer, extractOffers, dropNonPartnerVacancies } from '../src/lib/offers.ts'

const args = process.argv.slice(2)
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : ''
}
const flag = (name: string) => args.includes(`--${name}`)

await ensureSchema()

if (flag('drop-demo')) {
  await q(`delete from vacancies where url_original like '%example.com%'`)
  const { recomputeStats } = await import('../src/lib/stats.ts')
  await recomputeStats()
  console.log('Тестовые вакансии удалены')
}

if (flag('drop-legacy')) {
  const removed = await dropNonPartnerVacancies()
  console.log(`Удалено вакансий не из партнёрских фидов: ${removed}`)
}

async function importFile(path: string, provider: string) {
  const json = JSON.parse(readFileSync(path, 'utf8'))
  const rows = extractOffers(json)
  if (!rows.length) {
    console.log(`${path}: офферов не найдено`)
    return
  }
  const normalized = rows.flatMap((r) => normalizeOffer(r, provider))
  const stats = await importOffers(normalized)
  console.log(`${path} (${provider}): офферов ${rows.length}, вакансий +${stats.vacanciesInserted}, обновлено ${stats.vacanciesUpdated}`)
  if (stats.skipped.length) console.log(`  пропущено: ${stats.skipped.length} (${stats.skipped.slice(0, 3).join('; ')})`)
}

const file = arg('file')
const url = arg('url')
const provider = arg('provider') || 'pampadu'

if (file) {
  await importFile(file, provider)
} else if (url) {
  const stats = await importFeedUrl(url, provider)
  console.log(`URL ${url} (${provider}): ${stats.error ? `ошибка — ${stats.error}` : `+${stats.vacanciesInserted} новых, обновлено ${stats.vacanciesUpdated}`}`)
} else if (flag('all')) {
  const feeds: Array<[string, string]> = [
    ['pampadu', process.env.PAMPADU_FEED_URL || ''],
    ['leads', process.env.LEADS_FEED_URL || ''],
  ]
  for (const [code, feedUrl] of feeds) {
    if (!feedUrl) {
      console.log(`${code}: URL фида не задан (${code.toUpperCase()}_FEED_URL)`)
      continue
    }
    const stats = await importFeedUrl(feedUrl, code)
    console.log(`${code}: ${stats.error ? `ошибка — ${stats.error}` : `+${stats.vacanciesInserted} новых, обновлено ${stats.vacanciesUpdated}`}`)
  }
} else {
  // По умолчанию — все json-файлы из data/offers
  const dir = join(process.cwd(), 'data/offers')
  if (!existsSync(dir)) {
    console.log('Положите выгрузку фида в data/offers/*.json или укажите --url. Формат — см. README.')
    process.exit(0)
  }
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const code = name.includes('leads') ? 'leads' : name.includes('pampadu') ? 'pampadu' : 'pampadu'
    await importFile(join(dir, name), code)
  }
}

const totals = await q(`select
  (select count(*) from vacancies where status='active') as vacancies,
  (select count(*) from vacancies where status='active' and source='partner') as partner,
  (select count(*) from cities where vacancies_count > 0) as cities,
  (select count(*) from offers) as offers`)
console.log('Итого в базе:', totals[0])
process.exit(0)
