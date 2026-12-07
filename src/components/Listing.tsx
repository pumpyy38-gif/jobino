import Link from 'next/link'
import { VacancyList } from './VacancyCard'
import { Pagination } from './Pagination'
import { FILTER_TAGS, TAGS } from '@/lib/ui'
import { plural } from '@/lib/text'
import type { VacancyListItem } from '@/lib/queries'

export function FilterChips({
  counts,
  basePath,
  active,
}: {
  counts: Record<string, number>
  basePath: string
  active?: string | null
}) {
  const items = FILTER_TAGS.filter((t) => (counts[t] || 0) > 0)
  if (!items.length) return null
  return (
    <div className="chips" style={{ marginBottom: 16 }}>
      <Link href={basePath} className={`chip${!active ? ' is-active' : ''}`}>
        Все
      </Link>
      {items.map((t) => (
        <Link key={t} href={`${basePath}/${t}`} className={`chip${active === t ? ' is-active' : ''}`}>
          {TAGS[t]} <span className="count">{counts[t]}</span>
        </Link>
      ))}
    </div>
  )
}

/** Строка выдачи: сколько нашлось + переключатель сортировки. */
export function ListToolbar({
  total,
  basePath,
  sort,
  showSalary,
}: {
  total: number
  basePath: string
  sort?: string | null
  showSalary?: boolean
}) {
  const current = sort === 'salary' ? 'salary' : 'date'
  return (
    <div className="list-toolbar">
      <div className="found">
        Найдено <b className="tabular">{total}</b> {plural(total, ['вакансия', 'вакансии', 'вакансий'])}
      </div>
      <div className="sort">
        <span className="small">Сортировка:</span>
        {showSalary !== false && (
          <Link href={`${basePath}?sort=salary`} className={current === 'salary' ? 'is-active' : undefined}>
            по зарплате
          </Link>
        )}
        <Link href={`${basePath}?sort=date`} className={current === 'date' ? 'is-active' : undefined}>
          по дате
        </Link>
      </div>
    </div>
  )
}

export function Listing({
  items,
  total,
  page,
  perPage,
  basePath,
  emptyTitle = 'Ничего не нашлось',
  emptyCitySlug,
  sort,
  showSalary,
}: {
  items: VacancyListItem[]
  total: number
  page: number
  perPage: number
  basePath: string
  emptyTitle?: string
  emptyCitySlug?: string
  sort?: string | null
  showSalary?: boolean
}) {
  const makeHref = (p: number) => {
    const sp = new URLSearchParams()
    if (p > 1) sp.set('page', String(p))
    if (sort === 'salary') sp.set('sort', 'salary')
    const qs = sp.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }

  return (
    <>
      <ListToolbar total={total} basePath={basePath} sort={sort} showSalary={showSalary} />

      {items.length ? (
        <VacancyList items={items} showCity={false} />
      ) : (
        <div className="empty">
          <h3>{emptyTitle}</h3>
          <p className="muted">Попробуйте снять фильтры или посмотреть все вакансии города.</p>
          <div className="chips">
            <Link href={basePath} className="chip">Снять фильтры</Link>
            {emptyCitySlug && (
              <Link href={`/${emptyCitySlug}/vacancies`} className="chip">
                Все вакансии города
              </Link>
            )}
            <Link href="/poisk" className="chip">Искать по всей России</Link>
          </div>
        </div>
      )}
      <Pagination page={page} total={total} perPage={perPage} makeHref={makeHref} />
    </>
  )
}
