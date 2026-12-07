import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCity, cityProfessions, cityTotals, cityProfessionCount, cityCompanies, listVacancies, popularProfessions, listPosts } from '@/lib/queries'
import { VacancyList, CountLine } from '@/components/VacancyCard'
import { SearchBar } from '@/components/SearchBar'
import { Breadcrumbs, PageStats } from '@/components/Site'
import { IconArrow } from '@/components/Icons'
import { cityIntro } from '@/lib/textgen'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params
  const city = await getCity(slug)
  if (!city) return { title: 'Город не найден' }
  return pageMeta({
    title: `Работа в ${city.prepositional} — ${city.vacancies_count} вакансий`,
    description: `Свежие вакансии в ${city.prepositional}: ${city.vacancies_count} предложений от работодателей. Зарплаты, графики, вахта и подработка. Отклик без резюме.`,
    path: `/${city.slug}`,
  })
}

export default async function CityPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { city: slug } = await params
  const { page: pageRaw } = await searchParams
  const city = await getCity(slug)
  if (!city) notFound()

  const page = Math.max(1, Number(pageRaw) || 1)
  const [profs, totals, items, dirCount, topProfs, posts, comps] = await Promise.all([
    cityProfessions(city.id, 12),
    cityTotals(city.id),
    listVacancies({ cityId: city.id, page, perPage: 15 }),
    cityProfessionCount(city.id),
    popularProfessions(6),
    listPosts(),
    cityCompanies(city.id, 6),
  ])

  const intro = cityIntro(city, totals, profs)
  const salaryProfs = profs.filter((p) => p.median)

  return (
    <div className="container">
      <JsonLd data={breadcrumbLd([{ name: 'Главная', path: '/' }, { name: city.name, path: `/${city.slug}` }])} />
      <Breadcrumbs items={[{ label: city.name }]} />

      <div className="page-head has-stats">
        <div>
          <h1>Работа в {city.prepositional}</h1>
          <p className="sub">
            <CountLine n={totals.total} what="вакансия" /> от {totals.companies}{' '}
            {totals.companies === 1 ? 'компании' : 'компаний'}
            {city.slug === 'rossiya' ? ' по всей России' : ''}. Обновляется ежедневно.
          </p>
        </div>
        <PageStats
          items={[
            { value: totals.total, label: totals.total === 1 ? 'вакансия' : 'вакансий' },
            { value: totals.companies, label: totals.companies === 1 ? 'компания' : 'компаний' },
            ...(dirCount > 1
              ? [{ value: dirCount, label: plural(dirCount, ['направление', 'направления', 'направлений']) }]
              : []),
          ]}
        />
      </div>

      <SearchBar defaultCity={city.slug} defaultCityName={city.name} />

      {profs.length > 0 && (
        <section className="section" style={{ marginTop: 26 }}>
          <div className="section-head">
            <h2>Профессии в {city.prepositional}</h2>
            <span className="small muted">{profs.length} направлений</span>
          </div>
          <div className="grid grid-4">
            {profs.map((p) => (
              <Link key={p.slug} href={`/${city.slug}/vacancies/${p.slug}`} className="pill-card">
                <span className="name">{p.name}</span>
                <span className="meta">
                  {p.cnt} {plural(p.cnt, ['вакансия', 'вакансии', 'вакансий'])}
                  {p.median ? ` · медиана ${fmtMoney(p.median)} ₽` : ''}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="layout" style={{ marginTop: 34 }}>
        <div>
          <div className="section-head" style={{ marginBottom: 12 }}>
            <h2>Свежие вакансии</h2>
            {totals.total > items.length && (
              <Link href={`/${city.slug}/vacancies`}>
                Все {totals.total} <IconArrow size={14} />
              </Link>
            )}
          </div>
          {items.length ? (
            <VacancyList items={items} showCity={false} />
          ) : (
            <div className="empty">
              <h3>Пока нет активных вакансий</h3>
              <p className="muted">Посмотрите соседние города или профессии с вакансиями по всей России.</p>
              <div className="chips">
                <Link href="/goroda" className="chip">Другие города</Link>
                <Link href="/poisk" className="chip">Поиск по России</Link>
              </div>
            </div>
          )}
          <div className="prose" style={{ marginTop: 26 }}>
            {intro.map((p, i) => (
              <p key={i} className="muted">
                {p}
              </p>
            ))}
          </div>
        </div>

        <aside className="side">
          {salaryProfs.length > 0 && (
            <div className="card">
              <h3>Сколько платят</h3>
              <div className="side-list">
                {salaryProfs.slice(0, 8).map((p) => (
                  <Link key={p.slug} href={`/${city.slug}/salary/${p.slug}`}>
                    <span>{p.name}</span>
                    <span className="count tabular">{fmtMoney(p.median)} ₽</span>
                  </Link>
                ))}
              </div>
              <Link href={`/${city.slug}/salary`} className="small" style={{ display: 'inline-block', marginTop: 10 }}>
                Все зарплаты города
              </Link>
            </div>
          )}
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
          <div className="card">
            <h3>Популярные направления</h3>
            <div className="chips" style={{ marginTop: 10 }}>
              {topProfs.map((p) => (
                <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="chip" style={{ height: 32, fontSize: 13 }}>
                  {p.name}
                </Link>
              ))}
            </div>
          </div>
          {posts.length > 0 && (
            <div className="card">
              <h3>Читайте в журнале</h3>
              <div className="side-list">
                {posts.slice(0, 3).map((post) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`}>
                    <span>{post.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className="card">
            <h3>Разместить вакансию</h3>
            <p className="small muted" style={{ margin: '6px 0 12px' }}>
              200 ₽ за 30 дней. Вакансию увидят те, кто ищет работу в {city.prepositional}.
            </p>
            <Link href="/employer" className="btn btn-outline btn-sm btn-block">
              Разместить
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
