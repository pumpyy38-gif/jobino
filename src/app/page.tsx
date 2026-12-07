import Link from 'next/link'
import { SearchBar } from '@/components/SearchBar'
import { CountLine } from '@/components/VacancyCard'
import { IconArrow, IconBox, IconHammer, IconMed, IconShop, IconCup, IconTruck, IconBriefcase } from '@/components/Icons'
import { listCities, popularProfessions, latestVacancies, siteTotals, topSalaries } from '@/lib/queries'
import { fmtMoney, plural } from '@/lib/text'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: 'JOBINO — работа рядом, вакансии от проверенных партнёров',
  description:
    'Работа рядом: курьер, водитель, продавец, кладовщик, повар, медсестра. Вакансии от партнёрских программ, медианы зарплат по городам, отклик за минуту.',
  path: '/',
})

const SLUG_ICON: Record<string, React.ReactNode> = {
  kurier: <IconTruck size={22} />,
  voditel: <IconTruck size={22} />,
  kladovshchik: <IconBox size={22} />,
  komplektovshchik: <IconBox size={22} />,
  prodavec: <IconShop size={22} />,
  povar: <IconCup size={22} />,
  medsestra: <IconMed size={22} />,
  svarshchik: <IconHammer size={22} />,
}

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  transport: <IconTruck size={22} />,
  logistics: <IconBox size={22} />,
  production: <IconHammer size={22} />,
  construction: <IconHammer size={22} />,
  retail: <IconShop size={22} />,
  horeca: <IconCup size={22} />,
  medicine: <IconMed size={22} />,
  other: <IconBriefcase size={22} />,
}

export default async function HomePage() {
  const [cities, professions, totals, fresh, salaries] = await Promise.all([
    listCities(6),
    popularProfessions(8),
    siteTotals(),
    latestVacancies(8),
    topSalaries(3),
  ])

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-grid">
          <div className="hero-inner">
          <h1>
            Работа рядом — <i>без сюрпризов</i>
          </h1>
          <p className="lead">
            Вакансии от проверенных партнёров: реальные вилки, понятные условия, отклик в один клик.
          </p>
          <SearchBar />
          <div className="hero-stats">
            <div className="glass">
              <b>{new Intl.NumberFormat('ru-RU').format(totals.vacancies)}</b>
              <span>вакансий</span>
            </div>
            <div className="glass">
              <b>{totals.cities}</b>
              <span>{plural(totals.cities, ['город', 'города', 'городов'])}</span>
            </div>
            <div className="glass">
              <b>{totals.companies}</b>
              <span>компаний</span>
            </div>
            <div className="glass">
              <b>1 мин</b>
              <span>на отклик</span>
            </div>
          </div>
          </div>

          <aside className="steps">
            <h3>Как это работает</h3>
            <div className="step"><i>1</i><span>Выберите вакансию в своём городе или по всей России</span></div>
            <div className="step"><i>2</i><span>Откликнитесь: имя, телефон, согласие — минута</span></div>
            <div className="step"><i>3</i><span>Работодатель звонит в течение рабочего дня</span></div>
            <div className="step"><i>4</i><span>Выходите на работу — резюме и долгие собеседования не нужны</span></div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Популярные направления</h2>
          <Link href="/zarplaty">Сколько платят <IconArrow size={14} /></Link>
        </div>
        <div className="tiles">
          {professions.map((p) => (
            <Link key={p.slug} href={`/poisk?q=${encodeURIComponent(p.name)}`} className="tile">
              <span className="tile-ico">{SLUG_ICON[p.slug] || CATEGORY_ICON[p.category] || <IconBriefcase size={22} />}</span>
              <span>
                <b>{p.name}</b>
                <span>
                  {p.vacancies_count} {plural(p.vacancies_count, ['вакансия', 'вакансии', 'вакансий'])}
                </span>
              </span>
            </Link>
          ))}
          <Link href="/poisk" className="tile" style={{ borderStyle: 'dashed', background: 'var(--surface)' }}>
            <span className="tile-ico"><IconArrow size={20} /></span>
            <span>
              <b>Все направления</b>
              <span>полный список вакансий</span>
            </span>
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Свежие вакансии</h2>
          <Link href="/poisk">
            Все вакансии <IconArrow size={14} />
          </Link>
        </div>
        {fresh.length ? (
          <div className="grid grid-4">
            {fresh.slice(0, 8).map((v) => (
              <Link key={v.id} href={`/${v.city_slug}/vacancy/${v.id}`} className="mini">
                <span className="money">
                  {v.salary_to ? `${fmtMoney(v.salary_to)} ₽` : v.salary_from ? `от ${fmtMoney(v.salary_from)} ₽` : 'По договорённости'}
                </span>
                <span className="name">{v.title}</span>
                <span className="where">
                  {v.company_name} · {v.city_name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>Вакансии подключаются</h3>
            <p className="muted">
              Партнёрские программы ещё не передали фид. Как только подключим — здесь появятся вакансии.
            </p>
            <div className="chips">
              <Link href="/employer" className="chip">Разместить свою</Link>
              <Link href="/zarplaty" className="chip">Зарплаты по профессиям</Link>
            </div>
          </div>
        )}
      </section>

      {salaries.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Сколько платят</h2>
            <Link href="/zarplaty">Все зарплаты</Link>
          </div>
          <div className="grid grid-3">
            {salaries.map((s) => (
              <Link key={`${s.city_slug}-${s.profession_slug}`} href={`/${s.city_slug}/salary/${s.profession_slug}`} className="card card-link">
                <div className="small muted">
                  {s.profession_name} · {s.city_name}
                </div>
                <div className="tabular" style={{ fontSize: 28, fontWeight: 700, color: 'var(--money)', margin: '4px 0 2px' }}>
                  {fmtMoney(s.median)} ₽
                </div>
                <div className="small muted">
                  медиана по {s.count} {plural(s.count, ['вакансии', 'вакансиям', 'вакансиям'])}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Города</h2>
          <Link href="/goroda">Все города <IconArrow size={14} /></Link>
        </div>
        <div className="chips">
          {cities.map((c) => (
            <Link key={c.slug} href={`/${c.slug}`} className="chip">
              {c.name} <span className="count">{c.vacancies_count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="promo">
          <div>
            <h2>Ищете сотрудников?</h2>
            <p>Разместите вакансию за 200 ₽ на 30 дней. Оплата картой, без бухгалтерии и договора.</p>
          </div>
          <Link href="/employer" className="btn btn-primary">
            Разместить вакансию
          </Link>
        </div>
      </section>

      <p className="small muted" style={{ marginTop: 28 }}>
        <CountLine n={totals.vacancies} what="вакансия" /> от {totals.companies} компаний в {totals.cities}{' '}
        {plural(totals.cities, ['городе', 'городах', 'городах'])}. Данные обновляются ежедневно.
      </p>
    </div>
  )
}
