import Link from 'next/link'
import { nationalSalaries, listCities, popularProfessions } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { fmtMoney, plural } from '@/lib/text'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: 'Зарплаты по профессиям в России — медианы и диапазоны',
  description:
    'Сколько платят курьерам, водителям, продавцам, сварщикам, медсёстрам и другим специалистам. Медианы по профессиям и городам, динамика по месяцам.',
  path: '/zarplaty',
})

export default async function SalariesPage() {
  const [rows, cities, profs] = await Promise.all([nationalSalaries(40), listCities(24), popularProfessions(10)])

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Зарплаты' }]} />

      <div className="page-head">
        <h1>Сколько платят в России</h1>
        <p className="sub">
          Медианы по вакансиям с указанной зарплатой за месяц. Медиана — зарплата в середине списка: половина
          предложений выше, половина ниже. Это ориентир по рынку, а не данные Росстата.
        </p>
      </div>

      <section className="section" style={{ marginTop: 8 }}>
        <div className="section-head">
          <h2>По профессиям</h2>
          <span className="small muted">вся Россия</span>
        </div>
        <div className="grid grid-3">
          {rows.map((r) => (
            <div key={r.slug} className="card">
              <div className="small muted">{r.name}</div>
              <div className="tabular" style={{ fontSize: 24, fontWeight: 600, margin: '2px 0 4px' }}>
                {fmtMoney(r.median)} ₽
              </div>
              <div className="small muted">
                {r.cnt} {plural(r.cnt, ['вакансия', 'вакансии', 'вакансий'])} в {r.cities} городах
              </div>
              <div className="chips" style={{ marginTop: 10 }}>
                {cities.slice(0, 3).map((c) => (
                  <Link key={c.slug} href={`/${c.slug}/salary/${r.slug}`} className="chip" style={{ height: 30, fontSize: 13 }}>
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>По городам</h2>
          <Link href="/goroda">Все города</Link>
        </div>
        <div className="grid grid-4">
          {cities.map((c) => (
            <Link key={c.slug} href={`/${c.slug}/salary`} className="pill-card">
              <span className="name">{c.name}</span>
              <span className="meta">
                {c.vacancies_count} {plural(c.vacancies_count, ['вакансия', 'вакансии', 'вакансий'])}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Популярные профессии</h2>
        </div>
        <div className="chips">
          {profs.map((p) => (
            <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="chip">
              {p.name} <span className="count">{p.vacancies_count}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
