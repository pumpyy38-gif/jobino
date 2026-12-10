import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCity, listVacancies, countVacancies, tagCounts, cityProfessions, cityCompanies, popularProfessions } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { FilterChips, Listing } from '@/components/Listing'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const PER = 20

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params
  const city = await getCity(slug)
  if (!city) return { title: 'Город не найден' }
  // Считаем через тот же запрос, что и список: он учитывает вакансии «по всей России».
  const total = await countVacancies({ cityId: city.id })
  return pageMeta({
    title: `Вакансии в ${city.prepositional} — ${total} ${plural(total, ['предложение', 'предложения', 'предложений'])}`,
    description: `Все актуальные вакансии в ${city.prepositional}: графики, зарплаты, вахта и подработка. Фильтры по опыту и условиям, отклик без резюме.`,
    path: `/${city.slug}/vacancies`,
  })
}

export default async function CityVacanciesPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>
  searchParams: Promise<{ page?: string; sort?: string }>
}) {
  const { city: slug } = await params
  const { page: pageRaw, sort: sortRaw } = await searchParams
  const sort = sortRaw === 'salary' ? 'salary' : 'date'
  const city = await getCity(slug)
  if (!city) notFound()

  const page = Math.max(1, Number(pageRaw) || 1)
  const [items, total, counts, profs, comps, popular, withSalary] = await Promise.all([
    listVacancies({ cityId: city.id, page, perPage: PER, sort }),
    countVacancies({ cityId: city.id }),
    tagCounts(city.id),
    cityProfessions(city.id, 10),
    cityCompanies(city.id, 6),
    popularProfessions(8),
    countVacancies({ cityId: city.id, salaryMin: 1 }),
  ])
  const basePath = `/${city.slug}/vacancies`

  return (
    <div className="container">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Главная', path: '/' },
          { name: city.name, path: `/${city.slug}` },
          { name: 'Вакансии', path: basePath },
        ])}
      />
      <Breadcrumbs items={[{ label: city.name, href: `/${city.slug}` }, { label: 'Вакансии' }]} />

      <div className="page-head">
        <h1>Вакансии в {city.prepositional}</h1>
        <p className="sub">
          Свежие предложения от партнёров и работодателей: зарплаты, графики, вахта и подработка. Отклик — без резюме.
        </p>
      </div>

      <FilterChips counts={counts} basePath={basePath} />

      <div className="layout">
        <div>
          <Listing items={items} total={total} page={page} perPage={PER} basePath={basePath} emptyCitySlug={city.slug} sort={sort} showSalary={withSalary > 0} />
        </div>
        <aside className="side">
          <div className="card">
            <h3>Направления</h3>
            <div className="chips" style={{ marginTop: 10 }}>
              {popular.map((p) => (
                <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="chip" style={{ height: 30, fontSize: 12.5 }}>
                  {p.name} <span className="count">{p.vacancies_count}</span>
                </Link>
              ))}
            </div>
          </div>
          {comps.length > 0 && (
            <div className="card">
              <h3>Компании</h3>
              <div className="side-list">
                {comps.map((c) => (
                  <Link key={c.slug} href={`/company/${c.slug}`}>
                    <span>{c.name}</span>
                    <span className="count">{c.cnt}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {profs.length > 0 && (
          <div className="card">
            <h3>Профессии</h3>
            <div className="side-list">
              {profs.map((p) => (
                <Link key={p.slug} href={`/${city.slug}/vacancies/${p.slug}`}>
                  <span>{p.name}</span>
                  <span className="count">{p.cnt}</span>
                </Link>
              ))}
            </div>
          </div>
          )}
          {profs.filter((p) => p.median).length > 0 && (
            <div className="card">
              <h3>Медианы зарплат</h3>
              <div className="side-list">
                {profs
                  .filter((p) => p.median)
                  .slice(0, 6)
                  .map((p) => (
                    <Link key={p.slug} href={`/${city.slug}/salary/${p.slug}`}>
                      <span>{p.name}</span>
                      <span className="count tabular">{fmtMoney(p.median)} ₽</span>
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
