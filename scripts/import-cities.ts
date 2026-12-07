/**
 * Импорт списка городов России (1103 города) в базу.
 * Источник: реестр hflabs/city (ФИАС/КЛАДР, только города — без сёл и деревень).
 *
 *   npx tsx scripts/import-cities.ts            # залить в базу
 *   npx tsx scripts/import-cities.ts --sql      # только SQL для прода
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { q, exec, ensureSchema } from '../src/lib/db.ts'
import { slugify } from '../src/lib/text.ts'
import { prepositional } from '../src/lib/cities.ts'

interface Row {
  city: string
  region: string
  population: string
  geo_lat: string
  geo_lon: string
}

const csv = readFileSync(join(process.cwd(), 'data', 'russian-cities.csv'), 'utf-8')
const lines = csv.split(/\r?\n/).filter(Boolean)
const header = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim())
const idx = (name: string) => header.indexOf(name)

const iCity = idx('city')
const iRegion = idx('region')
const iPop = idx('population')
const iLat = idx('geo_lat')
const iLon = idx('geo_lon')

/** Простая разборка CSV с кавычками. */
function parseLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else quoted = !quoted
    } else if (ch === ',' && !quoted) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out
}

const rows: Row[] = []
const seen = new Set<string>()
for (const line of lines.slice(1)) {
  const parts = parseLine(line)
  const city = (parts[iCity] || '').trim()
  if (!city) continue
  const slug = slugify(city)
  if (seen.has(slug)) continue
  seen.add(slug)
  rows.push({
    city,
    region: (parts[iRegion] || '').trim(),
    population: (parts[iPop] || '').trim(),
    geo_lat: (parts[iLat] || '').trim(),
    geo_lon: (parts[iLon] || '').trim(),
  })
}

// Города федерального значения в датасете идут как регионы — координаты задаём руками
const FEDERAL: { city: string; region: string; population: string; geo_lat: string; geo_lon: string }[] = [
  { city: 'Москва', region: 'Москва', population: '13300000', geo_lat: '55.755826', geo_lon: '37.6173' },
  { city: 'Санкт-Петербург', region: 'Санкт-Петербург', population: '5600000', geo_lat: '59.93428', geo_lon: '30.335099' },
  { city: 'Севастополь', region: 'Севастополь', population: '550000', geo_lat: '44.61665', geo_lon: '33.525367' },
  { city: 'Байконур', region: 'Байконур', population: '76000', geo_lat: '45.6167', geo_lon: '63.3167' },
]
for (const f of FEDERAL) {
  const slug = slugify(f.city)
  if (!seen.has(slug)) {
    seen.add(slug)
    rows.push(f)
  }
}

console.log('городов в файле:', rows.length)

const quote = (v: string) => `'${v.replace(/'/g, "''")}'`

if (process.argv.includes('--sql')) {
  const values = rows
    .map((r) => {
      const lat = r.geo_lat ? Number(r.geo_lat) : null
      const lon = r.geo_lon ? Number(r.geo_lon) : null
      const pop = r.population ? Number(r.population) : null
      return `(${quote(r.city)}, ${quote(slugify(r.city))}, ${quote(prepositional(r.city))}, ${quote(r.region)}, ${pop ?? 'null'}, ${lat ?? 'null'}, ${lon ?? 'null'})`
    })
    .join(',\n')
  const sql = `insert into cities (name, slug, prepositional, region, population, lat, lon)
values
${values}
on conflict (slug) do update set
  name = excluded.name,
  prepositional = excluded.prepositional,
  region = excluded.region,
  population = coalesce(excluded.population, cities.population),
  lat = coalesce(excluded.lat, cities.lat),
  lon = coalesce(excluded.lon, cities.lon);\n`
  writeFileSync(join(process.cwd(), 'data', 'cities.sql'), sql, 'utf-8')
  console.log('SQL записан: data/cities.sql')
  process.exit(0)
}

await ensureSchema()

let added = 0
let updated = 0
for (const r of rows) {
  const slug = slugify(r.city)
  const existing = await q<{ id: number }>(`select id from cities where slug = $1`, [slug])
  const lat = r.geo_lat ? Number(r.geo_lat) : null
  const lon = r.geo_lon ? Number(r.geo_lon) : null
  const pop = r.population ? Number(r.population) : null

  if (existing.length) {
    await exec(
      `update cities set region = coalesce(nullif($2,''), region), population = coalesce($3, population),
              lat = coalesce($4, lat), lon = coalesce($5, lon) where id = $1`,
      [existing[0].id, r.region, pop, lat, lon],
    )
    updated++
  } else {
    await q(
      `insert into cities (name, slug, prepositional, region, population, lat, lon)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [r.city, slug, prepositional(r.city), r.region, pop, lat, lon],
    )
    added++
  }
}

const total = await q<{ c: number }>(`select count(*)::int as c from cities`)

// Поправить предложный падеж у городов, где он совпадает с названием (старые данные)
await exec(`update cities set prepositional = name where prepositional is null or prepositional = ''`)

console.log(JSON.stringify({ added, updated, total: total[0].c }))
process.exit(0)
