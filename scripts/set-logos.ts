/** Привязывает локальные логотипы компаний к записям companies. */
import { q, exec, ensureSchema } from '../src/lib/db.ts'

const MAP: Array<[string, string]> = [
  ['Яндекс.Еда', '/offers/yandex-eda.png'],
  ['Pampadu', '/offers/pampadu.png'],
  ['Burger King', '/offers/burger-king.png'],
  ['Efin', '/offers/efin.png'],
  ['Яндекс.Лавка', '/offers/yandex-lavka.png'],
]

await ensureSchema()
for (const [name, logo] of MAP) {
  await exec(`update companies set logo_url = $1 where name = $2`, [logo, name])
}
const rows = await q(`select name, logo_url from companies where logo_url is not null`)
console.log(rows)
process.exit(0)
