import { NextResponse } from 'next/server'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { q, q1, exec } from '@/lib/db'
import { slugify, plainText } from '@/lib/text'
import { prepositional } from '@/lib/cities'
import { matchProfession } from '@/lib/professions'
import { buildTags } from '@/lib/tags'
import { recomputeStats } from '@/lib/stats'
import { findDiscrimination, discriminationError } from '@/lib/moderation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const json = (d: unknown, s = 200) => NextResponse.json(d, { status: s })
const UPLOAD_DIR = join(process.cwd(), 'data/uploads')
const MAX_BYTES = 5 * 1024 * 1024
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

/** Создание вакансии вручную из админки: текст, ссылка, картинка с компьютера. */
export async function POST(req: Request) {
  try {
    return await createVacancy(req)
  } catch (e) {
    console.error('vacancy create failed', e)
    return json({ error: `Не удалось сохранить: ${(e as Error).message}` }, 500)
  }
}

async function createVacancy(req: Request) {
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return json({ error: 'Некорректная форма' }, 400)
  }

  const title = plainText(String(form.get('title') || '')).slice(0, 200)
  const cityName = String(form.get('city') || '').trim().slice(0, 60)
  const companyName = plainText(String(form.get('company') || '')).slice(0, 200)
  const description = plainText(String(form.get('description') || '')).slice(0, 6000)
  const link = String(form.get('link') || '').trim()
  const schedule = String(form.get('schedule') || '').trim().slice(0, 80) || null
  const professionSlug = String(form.get('profession') || '').trim()
  const salaryFrom = Number(form.get('salary_from')) || null
  const salaryTo = Number(form.get('salary_to')) || null
  const salaryPeriod = ['month', 'hour', 'shift'].includes(String(form.get('salary_period'))) ? String(form.get('salary_period')) : 'month'

  if (title.length < 3) return json({ error: 'Укажите название вакансии' }, 400)
  if (!cityName) return json({ error: 'Укажите город' }, 400)
  if (!description) return json({ error: 'Добавьте описание' }, 400)
  if (link && !/^https?:\/\//i.test(link)) return json({ error: 'Ссылка должна начинаться с http:// или https://' }, 400)
  if (salaryFrom && salaryTo && salaryTo < salaryFrom) return json({ error: 'Зарплата «до» меньше, чем «от»' }, 400)

  // ТК РФ: нельзя публиковать требования по полу, возрасту, национальности и т. п.
  const banned = findDiscrimination(title, description, companyName)
  if (banned.length > 0) return json({ error: discriminationError(banned), fields: banned }, 400)

  // Картинка: сохраняем в data/uploads и отдаём через /api/uploads/<файл>
  let imageUrl: string | null = null
  const file = form.get('image')
  if (file && typeof file === 'object' && 'arrayBuffer' in file) {
    const f = file as File
    if (f.size > MAX_BYTES) return json({ error: 'Картинка больше 5 МБ' }, 400)
    const ext = EXT[f.type]
    if (!ext) return json({ error: 'Формат картинки: PNG, JPG или WebP' }, 400)
    const buf = Buffer.from(await f.arrayBuffer())
    mkdirSync(UPLOAD_DIR, { recursive: true })
    const name = `${randomUUID()}.${ext}`
    writeFileSync(join(UPLOAD_DIR, name), buf)
    imageUrl = `/api/uploads/${name}`
  }

  // Город
  const citySlug = slugify(cityName)
  let city = await q1<{ id: number }>(`select id from cities where slug = $1`, [citySlug])
  if (!city) {
    city = await q1<{ id: number }>(
      `insert into cities (name, slug, prepositional) values ($1,$2,$3)
       on conflict (slug) do update set name = excluded.name returning id`,
      [cityName, citySlug, prepositional(cityName)],
    )
  }

  // Профессия: выбранная либо определённая по названию
  let profession = professionSlug
    ? await q1<{ id: number }>(`select id from professions where slug = $1`, [professionSlug])
    : null
  if (!profession) {
    const guessed = matchProfession(title)
    profession = await q1<{ id: number }>(
      `select id from professions where slug = $1`,
      [guessed?.slug || 'raznoe'],
    )
  }

  // Компания
  const compName = companyName || 'Работодатель'
  const companySlug = slugify(compName).slice(0, 48) + '-' + createHash('sha1').update(compName).digest('hex').slice(0, 6)
  let company = await q1<{ id: number }>(`select id from companies where slug = $1`, [companySlug])
  if (!company) {
    company = await q1<{ id: number }>(
      `insert into companies (name, slug) values ($1,$2) on conflict (slug) do update set name = excluded.name returning id`,
      [compName, companySlug],
    )
  }

  const tags = buildTags(title, description, salaryPeriod, schedule)
  const externalId = `manual:${randomUUID()}`
  const fullText = `${title} ${description} ${compName} ${cityName}`

  const row = await q1<{ id: string }>(
    `insert into vacancies
      (source, external_id, provider_code, title, description, city_id, profession_id, company_id,
       salary_from, salary_to, salary_period, schedule, employment, is_remote,
       published_at, expires_at, status, url_original, image_url, tags, content_hash, search_tsv)
     values ('direct',$1,'direct',$2,$3,$4,$5,$6,$7,$8,$9,$10,'Полная занятость',false,
             now(), now() + interval '30 days', 'active', $11, $12, $13::text[], $14,
             to_tsvector('russian', $15))
     returning id::text as id`,
    [
      externalId,
      title,
      description,
      city!.id,
      profession?.id ?? null,
      company!.id,
      salaryFrom,
      salaryTo,
      salaryPeriod,
      schedule,
      link || null,
      imageUrl,
      `{${tags.join(',')}}`,
      createHash('sha1').update(`${title}|${compName}|${cityName}|${description.slice(0, 120)}`).digest('hex'),
      fullText,
    ],
  )

  await recomputeStats()
  await exec(`insert into audit_log (actor, action, entity, entity_id, payload) values ('admin','vacancy.create','vacancy',$1,$2::jsonb)`, [
    row?.id || '',
    JSON.stringify({ title, city: cityName, link: link || null }),
  ])

  return json({ ok: true, id: row?.id, url: `/${citySlug}/vacancy/${row?.id}` }, 201)
}

/** Скрыть/вернуть вакансию или удалить насовсем (?permanent=1). */
export async function DELETE(req: Request) {
  const url = new URL(req.url)
  const id = Number(url.searchParams.get('id'))
  const action = url.searchParams.get('action') || 'hide'
  const permanent = url.searchParams.get('permanent') === '1'
  if (!id) return json({ error: 'Не указана вакансия' }, 400)

  if (permanent) {
    await q(`delete from vacancies where id = $1`, [id])
    await recomputeStats()
    return json({ ok: true, deleted: true })
  }

  const status = action === 'restore' ? 'active' : 'removed'
  await q(`update vacancies set status = $1, updated_at = now() where id = $2`, [status, id])
  await recomputeStats()
  return json({ ok: true, status })
}

/** Правка вакансии из админки: поля формы + ссылка для отклика и картинка. */
export async function PATCH(req: Request) {
  try {
    return await updateVacancy(req)
  } catch (e) {
    console.error('vacancy update failed', e)
    return json({ error: `Не удалось сохранить: ${(e as Error).message}` }, 500)
  }
}

async function updateVacancy(req: Request) {
  const url = new URL(req.url)
  const id = Number(url.searchParams.get('id'))
  if (!id) return json({ error: 'Не указана вакансия' }, 400)

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return json({ error: 'Некорректная форма' }, 400)
  }

  const title = plainText(String(form.get('title') || '')).slice(0, 200)
  const cityName = String(form.get('city') || '').trim().slice(0, 60)
  const companyName = plainText(String(form.get('company') || '')).slice(0, 200)
  const description = plainText(String(form.get('description') || '')).slice(0, 6000)
  const link = String(form.get('link') || '').trim()
  const schedule = String(form.get('schedule') || '').trim().slice(0, 80) || null
  const professionSlug = String(form.get('profession') || '').trim()
  const salaryFrom = Number(form.get('salary_from')) || null
  const salaryTo = Number(form.get('salary_to')) || null
  const salaryPeriod = ['month', 'hour', 'shift'].includes(String(form.get('salary_period'))) ? String(form.get('salary_period')) : 'month'

  if (title.length < 3) return json({ error: 'Укажите название вакансии' }, 400)
  if (!cityName) return json({ error: 'Укажите город' }, 400)
  if (!description) return json({ error: 'Добавьте описание' }, 400)
  if (link && !/^https?:\/\//i.test(link)) return json({ error: 'Ссылка должна начинаться с http:// или https://' }, 400)
  if (salaryFrom && salaryTo && salaryTo < salaryFrom) return json({ error: 'Зарплата «до» меньше, чем «от»' }, 400)

  const banned = findDiscrimination(title, description, companyName)
  if (banned.length > 0) return json({ error: discriminationError(banned), fields: banned }, 400)

  const current = await q1<{ id: number; image_url: string | null }>(`select id, image_url from vacancies where id = $1`, [id])
  if (!current) return json({ error: 'Вакансия не найдена' }, 404)

  let imageUrl: string | null = current.image_url
  const file = form.get('image')
  if (file && typeof file === 'object' && 'arrayBuffer' in file) {
    const f = file as File
    if (f.size > MAX_BYTES) return json({ error: 'Картинка больше 5 МБ' }, 400)
    const ext = EXT[f.type]
    if (!ext) return json({ error: 'Формат картинки: PNG, JPG или WebP' }, 400)
    mkdirSync(UPLOAD_DIR, { recursive: true })
    const name = `${randomUUID()}.${ext}`
    writeFileSync(join(UPLOAD_DIR, name), Buffer.from(await f.arrayBuffer()))
    imageUrl = `/api/uploads/${name}`
  }

  const citySlug = slugify(cityName)
  let city = await q1<{ id: number }>(`select id from cities where slug = $1`, [citySlug])
  if (!city) {
    city = await q1<{ id: number }>(
      `insert into cities (name, slug, prepositional) values ($1,$2,$3)
       on conflict (slug) do update set name = excluded.name returning id`,
      [cityName, citySlug, prepositional(cityName)],
    )
  }

  let profession = professionSlug
    ? await q1<{ id: number }>(`select id from professions where slug = $1`, [professionSlug])
    : null
  if (!profession) {
    const guessed = matchProfession(title)
    profession = await q1<{ id: number }>(`select id from professions where slug = $1`, [guessed?.slug || 'raznoe'])
  }

  const compName = companyName || 'Работодатель'
  const companySlug = slugify(compName).slice(0, 48) + '-' + createHash('sha1').update(compName).digest('hex').slice(0, 6)
  let company = await q1<{ id: number }>(`select id from companies where slug = $1`, [companySlug])
  if (!company) {
    company = await q1<{ id: number }>(
      `insert into companies (name, slug) values ($1,$2) on conflict (slug) do update set name = excluded.name returning id`,
      [compName, companySlug],
    )
  }

  const tags = buildTags(title, description, salaryPeriod, schedule)

  await q(
    `update vacancies set
       title = $2, description = $3, city_id = $4, profession_id = $5, company_id = $6,
       salary_from = $7, salary_to = $8, salary_period = $9, schedule = $10,
       url_original = $11, image_url = $12, tags = $13::text[], updated_at = now(),
       search_tsv = to_tsvector('russian', $14)
     where id = $1`,
    [
      id,
      title,
      description,
      city?.id,
      profession?.id ?? null,
      company?.id,
      salaryFrom,
      salaryTo,
      salaryPeriod,
      schedule,
      link || null,
      imageUrl,
      `{${tags.join(',')}}`,
      `${title} ${description} ${compName} ${cityName}`,
    ],
  )

  await recomputeStats()
  return json({ ok: true, url: `/${citySlug}/vacancy/${id}` })
}
