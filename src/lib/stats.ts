import { q, tx } from './db'
import { buildTags } from './tags'

/** Пересчёт счётчиков городов/профессий/компаний и медиан зарплат. */
export async function recomputeStats(): Promise<void> {
  await tx(async (c) => {
    await c.query(`update cities set vacancies_count = 0`)
    await c.query(`update professions set vacancies_count = 0`)
    await c.query(`update companies set vacancies_count = 0`)
    await c.query(`update cities set vacancies_count = sub.c from (
      select city_id, count(*)::int as c from vacancies where status = 'active' group by city_id) sub
      where cities.id = sub.city_id`)
    await c.query(`update professions set vacancies_count = coalesce(sub.c,0) from (
      select profession_id, count(*)::int as c from vacancies where status = 'active' group by profession_id) sub
      where professions.id = sub.profession_id`)
    await c.query(`update companies set vacancies_count = coalesce(sub.c,0) from (
      select company_id, count(*)::int as c from vacancies where status = 'active' group by company_id) sub
      where companies.id = sub.company_id`)

    await c.query(`delete from salary_stats where day = current_date`)
    await c.query(`
      insert into salary_stats (city_id, profession_id, day, median, p25, p75, count)
      select city_id, profession_id, current_date,
             percentile_cont(0.5) within group (order by s)::int,
             percentile_cont(0.25) within group (order by s)::int,
             percentile_cont(0.75) within group (order by s)::int,
             count(*)::int
      from (
        select city_id, profession_id,
          case salary_period
            when 'hour' then coalesce(nullif((coalesce(salary_from,0)+coalesce(salary_to,0))/2,0), salary_to, salary_from) * 164
            when 'shift' then coalesce(nullif((coalesce(salary_from,0)+coalesce(salary_to,0))/2,0), salary_to, salary_from) * 21
            else coalesce(nullif((coalesce(salary_from,0)+coalesce(salary_to,0))/2,0), salary_to, salary_from)
          end as s
        from vacancies
        where status = 'active' and city_id is not null
      ) t
      where s between 10000 and 3000000
      group by city_id, profession_id
      having count(*) >= 3`)
  })
}

/** Пересчитывает теги условий по актуальным правилам. */
export async function retagAll(): Promise<{ changed: number; total: number }> {
  const rows = await q<{ id: string; title: string; description: string; salary_period: string; schedule: string | null; tags: string[] | null }>(
    `select id::text as id, title, description, salary_period, schedule, tags from vacancies`,
  )
  let changed = 0
  await tx(async (c) => {
    for (const r of rows) {
      const tags = buildTags(r.title, r.description, r.salary_period, r.schedule)
      const current = Array.isArray(r.tags) ? r.tags : []
      if (tags.length === current.length && tags.every((t) => current.includes(t))) continue
      await c.query(`update vacancies set tags = $1::text[] where id = $2`, [`{${tags.join(',')}}`, r.id])
      changed++
    }
  })
  return { changed, total: rows.length }
}
