import Link from 'next/link'
import { getCity, listCities, searchVacancies, latestVacancies, popularProfessions } from '@/lib/queries'
import { SearchBar } from '@/components/SearchBar'
import { VacancyList } from '@/components/VacancyCard'
import { Pagination } from '@/components/Pagination'
import { Breadcrumbs } from '@/components/Site'
import { plural } from '@/lib/text'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const PER = 20

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; city?: string }> }) {
  const { q, city } = await searchParams
  return pageMeta({
    title: q ? `Поиск работы: ${q}` : 'Поиск вакансий по всей России',
    description: q
      ? `Вакансии по запросу «${q}»: актуальные предложения с зарплатой и графиком, отклик без резюме.`
      : 'Поиск работы по всей России: фильтры по городу и профессии, честные зарплаты, отклик в один клик.',
    path: '/poisk',
    noindex: Boolean(q),
  })
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; page?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q || '').trim().slice(0, 80)
  const citySlug = (sp.city || '').trim()
  const page = Math.max(1, Number(sp.page) || 1)

  const [cities, profs, city] = await Promise.all([listCities(40), popularProfessions(10), citySlug ? getCity(citySlug) : null])

  const result = q
    ? await searchVacancies({ q, cityId: city?.id ?? null, page, perPage: PER })
    : { rows: await latestVacancies(PER), total: 0 }

  const makeHref = (p: number) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (citySlug) params.set('city', citySlug)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return `/poisk${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Поиск вакансий' }]} />

      <div className="page-head">
        <h1>{q ? `Вакансии: ${q}` : 'Поиск работы по всей России'}</h1>
        <p className="sub">
          {q
            ? `${result.total} ${plural(result.total, ['вакансия', 'вакансии', 'вакансий'])}${city ? ` в ${city.prepositional}` : ' по всей России'}`
            : 'Введите профессию или ключевое слово. Можно выбрать город — или искать по всей стране.'}
        </p>
      </div>

      <SearchBar defaultQuery={q} defaultCity={citySlug} defaultCityName={city?.name || ''} />

      {!q && (
        <div className="chips" style={{ marginTop: 14 }}>
          {profs.map((p) => (
            <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="chip">
              {p.name} <span className="count">{p.vacancies_count}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="layout" style={{ marginTop: 26 }}>
        <div>
          {result.rows.length ? (
            <>
              <VacancyList items={result.rows} />
              {q && <Pagination page={page} total={result.total} perPage={PER} makeHref={makeHref} />}
            </>
          ) : (
            <div className="empty">
              <h3>По запросу ничего не нашлось</h3>
              <p className="muted">Попробуйте другое слово, более общее название профессии или другой город.</p>
              <div className="chips">
                {profs.slice(0, 4).map((p) => (
                  <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="chip">
                    {p.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="side">
          <div className="card">
            <h3>Популярные города</h3>
            <div className="side-list">
              {cities.slice(0, 10).map((c) => (
                <Link key={c.slug} href={`/${c.slug}/vacancies`}>
                  <span>{c.name}</span>
                  <span className="count">{c.vacancies_count}</span>
                </Link>
              ))}
            </div>
            <Link href="/goroda" className="small" style={{ display: 'inline-block', marginTop: 10 }}>
              Все города
            </Link>
          </div>
          <div className="card">
            <h3>Зарплаты</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              Медианы по профессиям и городам — чтобы понять рынок до отклика.
            </p>
            <Link href="/zarplaty" className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>
              Смотреть зарплаты
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
