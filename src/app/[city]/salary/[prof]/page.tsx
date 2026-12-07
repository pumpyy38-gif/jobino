import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCity, getProfession, salaryStats, salarySeries, topEmployers, highPaying, salaryCities } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { SalaryRangeBar, MonthlyBars, StatCard } from '@/components/Salary'
import { VacancyList } from '@/components/VacancyCard'
import { PROFESSIONS } from '@/lib/professions'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, faqLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ city: string; prof: string }> }) {
  const { city: citySlug, prof: profSlug } = await params
  const city = await getCity(citySlug)
  const prof = await getProfession(profSlug)
  if (!city || !prof) return { title: 'Страница не найдена' }
  const stats = await salaryStats(city.id, prof.id)
  const entry = PROFESSIONS.find((p) => p.slug === profSlug)
  return pageMeta({
    title: stats
      ? `Сколько платят ${entry ? entry.dative : prof.name} в ${city.prepositional} — медиана ${fmtMoney(stats.median)} ₽`
      : `Зарплата ${prof.name} в ${city.prepositional}`,
    description: stats
      ? `Медианная зарплата ${prof.name.toLowerCase()} в ${city.prepositional} — ${fmtMoney(stats.median)} ₽ в месяц, диапазон от ${fmtMoney(stats.p25)} до ${fmtMoney(stats.p75)} ₽ по ${stats.count} вакансиям.`
      : `Зарплаты по профессии «${prof.name}» в ${city.prepositional}: данные по актуальным вакансиям и динамика по месяцам.`,
    path: `/${city.slug}/salary/${prof.slug}`,
  })
}

export default async function SalaryPage({ params }: { params: Promise<{ city: string; prof: string }> }) {
  const { city: citySlug, prof: profSlug } = await params
  const city = await getCity(citySlug)
  const prof = await getProfession(profSlug)
  if (!city || !prof) notFound()

  const [stats, series, employers, top, otherCities] = await Promise.all([
    salaryStats(city.id, prof.id),
    salarySeries(city.id, prof.id, 6),
    topEmployers(city.id, prof.id, 5),
    highPaying(city.id, prof.id, 6),
    salaryCities(prof.id, 8),
  ])

  const entry = PROFESSIONS.find((p) => p.slug === profSlug)
  const dative = entry?.dative || prof.name
  const low = stats ? Math.max(0, Math.round((stats.p25 * 0.75) / 1000) * 1000) : 0
  const high = stats ? Math.round((stats.p75 * 1.25) / 1000) * 1000 : 0
  const hasData = Boolean(stats)

  const faq = [
    {
      q: `Сколько платят ${dative} в ${city.prepositional}?`,
      a: hasData
        ? `Медиана — ${fmtMoney(stats!.median)} ₽ в месяц по ${stats!.count} вакансиям с указанной зарплатой. Половина работодателей предлагает больше, половина — меньше. Средний диапазон: ${fmtMoney(stats!.p25)}–${fmtMoney(stats!.p75)} ₽.`
        : `Пока слишком мало вакансий с указанной зарплатой, чтобы считать медиану. Смотрите отдельные объявления и уточняйте оплату на звонке.`,
    },
    {
      q: 'От чего зависит зарплата?',
      a: 'От графика (смены, ночные, вахта), опыта, наличия разряда или допуска, а также от региона: в областных центрах ставки выше, чем в райцентрах.',
    },
    {
      q: 'Это официальная статистика?',
      a: 'Нет. Мы считаем медиану по зарплатам, которые указывают работодатели в своих вакансиях. Это ориентир по рынку, а не данные Росстата.',
    },
    {
      q: 'Где найти такие вакансии?',
      a: `Ниже — предложения с высокой зарплатой по профессии «${prof.name}» в ${city.prepositional}. Полный список — на странице профессии.`,
    },
  ]

  return (
    <div className="container">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Главная', path: '/' },
            { name: city.name, path: `/${city.slug}` },
            { name: 'Зарплаты', path: `/${city.slug}/salary` },
            { name: prof.name, path: `/${city.slug}/salary/${prof.slug}` },
          ]),
          faqLd(faq),
        ]}
      />
      <Breadcrumbs
        items={[
          { label: city.name, href: `/${city.slug}` },
          { label: 'Зарплаты', href: `/${city.slug}/salary` },
          { label: prof.name },
        ]}
      />

      <div className="page-head">
        <h1>
          Сколько платят {dative} в {city.prepositional}
        </h1>
        <p className="sub">
          {hasData ? (
            <>
              По {stats!.count} {plural(stats!.count, ['вакансии', 'вакансиям', 'вакансиям'])} с указанной зарплатой
            </>
          ) : (
            'Недостаточно данных для медианы — показываем отдельные вакансии'
          )}
        </p>
      </div>

      {hasData && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <div className="salary-hero">
            <div>
              <div className="small muted">Медиана в месяц</div>
              <div className="salary-big tabular">{fmtMoney(stats!.median)} ₽</div>
            </div>
            <div className="small muted" style={{ flex: 1, minWidth: 240 }}>
              Медиана — это зарплата в середине списка: половина вакансий выше, половина ниже. Она устойчивее к
              «зарплатным приманкам» в объявлениях.
            </div>
          </div>
          <SalaryRangeBar p25={stats!.p25} median={stats!.median} p75={stats!.p75} min={low} max={high} />
        </div>
      )}

      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <StatCard label="Нижняя четверть (p25)" value={hasData ? `${fmtMoney(stats!.p25)} ₽` : '—'} hint="25% вакансий ниже" />
        <StatCard label="Верхняя четверть (p75)" value={hasData ? `${fmtMoney(stats!.p75)} ₽` : '—'} hint="75% вакансий ниже" />
        <StatCard label="Вакансий с зарплатой" value={hasData ? String(stats!.count) : '0'} hint={`в ${city.prepositional}`} />
      </div>

      {series.length > 1 && (
        <section className="section" style={{ marginTop: 0 }}>
          <div className="section-head">
            <h2>Динамика по месяцам</h2>
            <span className="small muted">медиана, последние {series.length} мес.</span>
          </div>
          <div className="card">
            <MonthlyBars data={series} />
          </div>
        </section>
      )}

      <div className="layout" style={{ marginTop: 28 }}>
        <div>
          <section>
            <div className="section-head">
              <h2>Вакансии с высокой зарплатой</h2>
              <Link href={`/${city.slug}/vacancies/${prof.slug}`}>Все {prof.name.toLowerCase()}</Link>
            </div>
            {top.length ? (
              <VacancyList items={top} showCity={false} />
            ) : (
              <div className="empty">
                <h3>Сейчас нет активных вакансий</h3>
                <p className="muted">Загляните позже — выдача обновляется ежедневно.</p>
              </div>
            )}
          </section>

          <section className="section">
            <h2 style={{ marginBottom: 12 }}>Частые вопросы</h2>
            <div className="faq">
              {faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className="side">
          {employers.length > 0 && (
            <div className="card">
              <h3>Кто платит больше всех</h3>
              <div className="side-list">
                {employers.map((e) => (
                  <Link key={e.slug} href={`/company/${e.slug}`}>
                    <span>{e.name}</span>
                    <span className="count tabular">{fmtMoney(e.median)} ₽</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {otherCities.length > 0 && (
            <div className="card">
              <h3>В других городах</h3>
              <div className="side-list">
                {otherCities.map((c) => (
                  <Link key={c.slug} href={`/${c.slug}/salary/${prof.slug}`}>
                    <span>{c.name}</span>
                    <span className="count tabular">{fmtMoney(c.median)} ₽</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <h3>Найти работу</h3>
            <div className="side-list">
              <Link href={`/${city.slug}/vacancies/${prof.slug}`}>
                <span>Все вакансии профессии</span>
              </Link>
              <Link href={`/${city.slug}/salary`}>
                <span>Зарплаты в {city.prepositional}</span>
              </Link>
              <Link href="/zarplaty">
                <span>Зарплаты по России</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
