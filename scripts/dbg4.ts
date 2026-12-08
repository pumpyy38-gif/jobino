import { q, ensureSchema } from '../src/lib/db.ts'
await ensureSchema()
const p = await q<{slug:string;name:string}>(`select slug, name from professions order by id`)
console.log('ПРОФЕССИИ:', p.map(x=>x.slug).join(' '))
process.exit(0)
