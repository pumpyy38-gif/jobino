import { q, q1 } from './db'

export interface City {
  id: number
  name: string
  slug: string
  prepositional: string
  region: string | null
  vacancies_count: number
}

export interface Profession {
  id: number
  name: string
  slug: string
  category: string
  is_popular: boolean
  vacancies_count: number
}

export interface VacancyListItem {
  id: string
  title: string
  salary_from: number | null
  salary_to: number | null
  salary_period: string
  published_at: string | Date
  tags: string[] | null
  schedule: string | null
  experience: string | null
  employment: string | null
  is_remote: boolean
  provider_code?: string | null
  image_url?: string | null
  company_name: string | null
  company_slug: string | null
  company_logo?: string | null
  city_name: string | null
  city_slug: string | null
  city_prepositional?: string | null
  profession_slug: string | null
  profession_name: string | null
}

const LIST_COLUMNS = `
  v.id::text as id, v.title, v.salary_from, v.salary_to, v.salary_period, v.published_at,
  v.tags, v.schedule, v.experience, v.employment, v.is_remote, v.provider_code, v.image_url,
  c.name as company_name, c.slug as company_slug, c.logo_url as company_logo,
  ci.name as city_name, ci.slug as city_slug, ci.prepositional as city_prepositional,
  p.slug as profession_slug, p.name as profession_name
`

export async function getCity(slug: string): Promise<City | null> {
  return q1<City>(`select id, name, slug, prepositional, region, vacancies_count from cities where slug = $1`, [slug])
}

export async function getProfession(slug: string): Promise<Profession | null> {
  return q1<Profession>(`select id, name, slug, category, is_popular, vacancies_count from professions where slug = $1`, [slug])
}

export async function listCities(limit = 24): Promise<City[]> {
  return q<City>(
    `select id, name, slug, prepositional, region, vacancies_count from cities
     where is_active = true and vacancies_count > 0 order by vacancies_count desc limit $1`,
    [limit],
  )
}

export async function listAllCities(): Promise<City[]> {
  return q<City>(
    `select id, name, slug, prepositional, region, vacancies_count from cities
     where is_active = true and vacancies_count > 0 order by name asc`,
  )
}

export async function popularProfessions(limit = 8): Promise<Profession[]> {
  return q<Profession>(
    `select id, name, slug, category, is_popular, vacancies_count from professions
     where vacancies_count > 0 and slug <> 'raznoe'
     order by is_popular desc, vacancies_count desc limit $1`,
    [limit],
  )
}

export async function siteTotals() {
  const row = await q1<{ vacancies: string; cities: string; companies: string }>(
    `select (select count(*) from vacancies where status='active') as vacancies,
            (select count(*) from cities where vacancies_count > 0) as cities,
            (select count(*) from companies where vacancies_count > 0) as companies`,
  )
  return {
    vacancies: Number(row?.vacancies ?? 0),
    cities: Number(row?.cities ?? 0),
    companies: Number(row?.companies ?? 0),
  }
}

export async function latestVacancies(limit = 8): Promise<VacancyListItem[]> {
  return q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where v.status = 'active'
     order by v.published_at desc
     limit $1`,
    [limit],
  )
}

export async function topSalaries(limit = 3) {
  return q<{ city_name: string; city_slug: string; profession_name: string; profession_slug: string; median: number; count: number }>(
    `select ci.name as city_name, ci.slug as city_slug, p.name as profession_name, p.slug as profession_slug,
            s.median, s.count
     from salary_stats s
     join cities ci on ci.id = s.city_id
     join professions p on p.id = s.profession_id
     where s.day = current_date and s.count >= 8 and s.median > 45000 and p.slug <> 'raznoe'
     order by s.count desc, s.median desc
     limit $1`,
    [limit],
  )
}

export async function cityProfessions(cityId: number, limit = 12) {
  return q<{ slug: string; name: string; cnt: number; median: number | null }>(
    `select p.slug, p.name, count(*)::int as cnt, max(s.median) as median
     from vacancies v
     join professions p on p.id = v.profession_id
     left join salary_stats s on s.city_id = v.city_id and s.profession_id = p.id and s.day = current_date
     where (v.city_id = $1 or v.city_id = ${NATIONAL_CITY}) and v.status = 'active' and p.slug <> 'raznoe'
     group by p.slug, p.name
     having count(*) >= 3
     order by cnt desc
     limit $2`,
    [cityId, limit],
  )
}

export async function cityProfessionCount(cityId: number): Promise<number> {
  const row = await q1<{ c: string }>(
    `select count(distinct profession_id)::int as c from vacancies
     where (city_id = $1 or city_id = ${NATIONAL_CITY}) and status = 'active' and profession_id is not null`,
    [cityId],
  )
  return Number(row?.c ?? 0)
}

export async function cityTotals(cityId: number) {
  const row = await q1<{ total: string; with_salary: string; companies: string }>(
    `select count(*) as total,
            count(*) filter (where coalesce(salary_to, salary_from) is not null) as with_salary,
            count(distinct company_id) as companies
     from vacancies where (city_id = $1 or city_id = ${NATIONAL_CITY}) and status = 'active'`,
    [cityId],
  )
  return {
    total: Number(row?.total ?? 0),
    withSalary: Number(row?.with_salary ?? 0),
    companies: Number(row?.companies ?? 0),
  }
}

export interface VacancyFilters {
  cityId: number
  professionId?: number | null
  tag?: string | null
  salaryMin?: number | null
  q?: string | null
  sort?: 'date' | 'salary' | null
  page?: number
  perPage?: number
}

const NATIONAL_CITY = `(select id from cities where slug = 'rossiya')`

function filterSql(f: VacancyFilters, startIdx: number) {
  // В городе показываем местные вакансии и федеральные («по всей России»).
  const where: string[] = ['v.status = \'active\'', `(v.city_id = $1 or v.city_id = ${NATIONAL_CITY})`]
  const params: unknown[] = [f.cityId]
  let i = startIdx
  if (f.professionId) { where.push(`v.profession_id = $${i++}`); params.push(f.professionId) }
  if (f.tag) { where.push(`$${i++} = any(v.tags)`); params.push(f.tag) }
  if (f.salaryMin) { where.push(`coalesce(v.salary_to, v.salary_from) >= $${i++}`); params.push(f.salaryMin) }
  if (f.q) { where.push(`v.search_tsv @@ plainto_tsquery('russian', $${i++})`); params.push(f.q) }
  return { sql: where.join(' and '), params, next: i }
}

export async function listVacancies(f: VacancyFilters) {
  const per = f.perPage ?? 20
  const page = Math.max(1, f.page ?? 1)
  const { sql, params } = filterSql(f, 2)
  const rows = await q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where ${sql}
     order by ${f.sort === 'salary' ? 'coalesce(v.salary_to, v.salary_from) desc nulls last, v.published_at desc' : 'v.published_at desc'}
     limit ${per} offset ${(page - 1) * per}`,
    params,
  )
  return rows
}

export async function countVacancies(f: VacancyFilters) {
  const { sql, params } = filterSql(f, 2)
  const row = await q1<{ cnt: string }>(`select count(*) as cnt from vacancies v where ${sql}`, params)
  return Number(row?.cnt ?? 0)
}

export async function tagCounts(cityId: number, professionId?: number | null) {
  const params: unknown[] = [cityId]
  let extra = ''
  if (professionId) { extra = ' and profession_id = $2'; params.push(professionId) }
  const rows = await q<{ tag: string; cnt: string }>(
    `select t.tag, count(*) as cnt
     from vacancies v, unnest(v.tags) as t(tag)
     where v.city_id = $1 and v.status = 'active'${extra}
     group by t.tag order by cnt desc`,
    params,
  )
  return Object.fromEntries(rows.map((r) => [r.tag, Number(r.cnt)])) as Record<string, number>
}

export async function getVacancy(id: string) {
  return q1<VacancyListItem & { description: string; url_original: string | null; city_id: number; profession_id: number; tags: string[] | null }>(
    `select ${LIST_COLUMNS}, v.description, v.url_original, v.city_id, v.profession_id
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where v.id = $1 and v.status = 'active'`,
    [id],
  )
}

export async function similarVacancies(v: { city_id: number; profession_id: number; id: string }, limit = 6) {
  return q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where v.status = 'active' and v.city_id = $1 and v.id <> $2
       and (v.profession_id = $3::int or $3::int is null)
     order by v.published_at desc limit $4`,
    [v.city_id, v.id, v.profession_id, limit],
  )
}

export async function salaryStats(cityId: number, professionId: number) {
  return q1<{ median: number; p25: number; p75: number; count: number }>(
    `select median, p25, p75, count from salary_stats
     where city_id = $1 and profession_id = $2 and day = current_date`,
    [cityId, professionId],
  )
}

export async function salarySeries(cityId: number, professionId: number, months = 6) {
  return q<{ month: string; median: number; count: number }>(
    `select to_char(date_trunc('month', published_at), 'YYYY-MM') as month,
            percentile_cont(0.5) within group (order by coalesce(salary_to, salary_from))::int as median,
            count(*)::int as count
     from vacancies
     where city_id = $1 and profession_id = $2 and status = 'active'
       and coalesce(salary_to, salary_from) between 10000 and 3000000
     group by 1 order by 1 desc limit $3`,
    [cityId, professionId, months],
  )
}

export async function topEmployers(cityId: number, professionId: number, limit = 5) {
  return q<{ name: string; slug: string; cnt: string; median: number | null }>(
    `select c.name, c.slug, count(*)::int as cnt,
            percentile_cont(0.5) within group (order by coalesce(v.salary_to, v.salary_from))::int as median
     from vacancies v join companies c on c.id = v.company_id
     where v.city_id = $1 and v.profession_id = $2 and v.status = 'active'
       and coalesce(v.salary_to, v.salary_from) is not null
     group by c.name, c.slug order by cnt desc limit $3`,
    [cityId, professionId, limit],
  )
}

export async function highPaying(cityId: number, professionId: number, limit = 6) {
  return q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where v.city_id = $1 and v.profession_id = $2 and v.status = 'active'
     order by coalesce(v.salary_to, v.salary_from) desc nulls last limit $3`,
    [cityId, professionId, limit],
  )
}

export async function salaryCities(professionId: number, limit = 8) {
  return q<{ slug: string; name: string; prepositional: string; median: number; count: number }>(
    `select ci.slug, ci.name, ci.prepositional, s.median, s.count
     from salary_stats s join cities ci on ci.id = s.city_id
     where s.profession_id = $1 and s.day = current_date and s.count >= 5
     order by s.median desc limit $2`,
    [professionId, limit],
  )
}

export async function relatedProfessions(cityId: number, professionId: number, limit = 6) {
  return q<{ slug: string; name: string; cnt: string }>(
    `select p.slug, p.name, count(*)::int as cnt
     from vacancies v join professions p on p.id = v.profession_id
     where v.city_id = $1 and v.profession_id <> $2 and v.status = 'active' and p.slug <> 'raznoe'
       and p.category = (select category from professions where id = $2)
     group by p.slug, p.name order by cnt desc limit $3`,
    [cityId, professionId, limit],
  )
}

export async function getCompany(slug: string) {
  return q1<{ id: number; name: string; slug: string; inn: string | null; description: string | null; vacancies_count: number }>(
    `select id, name, slug, inn, description, vacancies_count from companies where slug = $1`,
    [slug],
  )
}

export async function companyVacancies(companyId: number, limit = 30) {
  return q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where v.company_id = $1 and v.status = 'active'
     order by v.published_at desc limit $2`,
    [companyId, limit],
  )
}

export async function searchVacancies(params: { q: string; cityId?: number | null; page?: number; perPage?: number }) {
  const per = params.perPage ?? 20
  const page = Math.max(1, params.page ?? 1)
  const where: string[] = [`v.status = 'active'`, `v.search_tsv @@ plainto_tsquery('russian', $1)`]
  const args: unknown[] = [params.q]
  if (params.cityId) { where.push(`v.city_id = $2`); args.push(params.cityId) }
  const sql = where.join(' and ')
  const rows = await q<VacancyListItem>(
    `select ${LIST_COLUMNS}
     from vacancies v
     left join companies c on c.id = v.company_id
     left join cities ci on ci.id = v.city_id
     left join professions p on p.id = v.profession_id
     where ${sql}
     order by ts_rank(v.search_tsv, plainto_tsquery('russian', $1)) desc, v.published_at desc
     limit ${per} offset ${(page - 1) * per}`,
    args,
  )
  const cnt = await q1<{ cnt: string }>(`select count(*) as cnt from vacancies v where ${sql}`, args)
  return { rows, total: Number(cnt?.cnt ?? 0) }
}

export async function listPosts() {
  return q<{ slug: string; title: string; excerpt: string; published_at: string }>(
    `select slug, title, excerpt, published_at from postings where is_published = true order by published_at desc`,
  )
}

export async function getPost(slug: string) {
  return q1<{ slug: string; title: string; excerpt: string; body: string; published_at: string }>(
    `select slug, title, excerpt, body, published_at from postings where slug = $1 and is_published = true`,
    [slug],
  )
}

export async function nationalSalaries(limit = 40) {
  return q<{ slug: string; name: string; median: number; cnt: number; cities: number }>(
    `select p.slug, p.name,
            percentile_cont(0.5) within group (order by coalesce(v.salary_to, v.salary_from))::int as median,
            count(*)::int as cnt, count(distinct v.city_id)::int as cities
     from vacancies v join professions p on p.id = v.profession_id
     where v.status = 'active' and v.salary_period = 'month'
       and coalesce(v.salary_to, v.salary_from) between 10000 and 3000000
     group by p.slug, p.name
     having count(*) >= 3
     order by cnt desc limit $1`,
    [limit],
  )
}

/** Страницы для sitemap: города, профессии×города, вакансии, статьи. */
export async function sitemapData() {
  const cities = await q<{ slug: string }>(`select slug from cities where vacancies_count > 0 order by id`)
  const profPairs = await q<{ city_slug: string; prof_slug: string }>(
    `select ci.slug as city_slug, p.slug as prof_slug
     from vacancies v join cities ci on ci.id = v.city_id join professions p on p.id = v.profession_id
     where v.status = 'active' and p.slug <> 'raznoe'
     group by ci.slug, p.slug having count(*) >= 3`,
  )
  const vacancies = await q<{ id: string; city_slug: string }>(
    `select v.id::text as id, ci.slug as city_slug from vacancies v join cities ci on ci.id = v.city_id
     where v.status = 'active' order by v.published_at desc limit 40000`,
  )
  const posts = await q<{ slug: string }>(`select slug from postings where is_published = true`)
  return { cities, profPairs, vacancies, posts }
}

/** Компании города: имя, ссылка, число вакансий. */
export async function cityCompanies(cityId: number, limit = 8) {
  return q<{ name: string; slug: string; cnt: string }>(
    `select c.name, c.slug, count(*)::text as cnt
     from vacancies v join companies c on c.id = v.company_id
     where v.status = 'active' and (v.city_id = $1 or v.city_id = ${NATIONAL_CITY})
     group by c.name, c.slug
     order by count(*) desc, c.name
     limit ${limit}`,
    [cityId],
  )
}

/** Компании с вакансиями — для блока «Работодатели» на главной. */
export async function topCompanies(limit = 6) {
  return q<{ name: string; slug: string; vacancies_count: number }>(
    `select c.name, c.slug, c.vacancies_count from companies c
     where c.vacancies_count > 0
     order by c.vacancies_count desc, c.name
     limit ${limit}`,
  )
}
