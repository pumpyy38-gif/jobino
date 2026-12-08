import Link from 'next/link'
import { SearchBar } from '@/components/SearchBar'
import { IconArrow, IconBox, IconHammer, IconMed, IconShop, IconCup, IconTruck, IconBriefcase, IconCheck, IconChart, IconPin } from '@/components/Icons'
import {
  listCities,
  popularProfessions,
  latestVacancies,
  siteTotals,
  topSalaries,
  topCompanies,
  listPosts,
} from '@/lib/queries'
import { fmtMoney, plural, timeAgo } from '@/lib/text'
import { pageMeta } from '@/lib/seo'
import { monogram } from '@/lib/ui'
import { coverFor } from '@/lib/covers'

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

function money(v: { salary_from: number | null; salary_to: number | null }) {
  if (v.salary_to && v.salary_from) return `${fmtMoney(v.salary_from)} — ${fmtMoney(v.salary_to)} ₽`
  if (v.salary_to) return `до ${fmtMoney(v.salary_to)} ₽`
  if (v.salary_from) return `от ${fmtMoney(v.salary_from)} ₽`
  return 'По договорённости'
}

export default async function HomePage() {
  const [cities, professions, totals, fresh, salaries, companies, posts] = await Promise.all([
    listCities(10),
    popularProfessions(8),
    siteTotals(),
    latestVacancies(8),
    topSalaries(3),
    topCompanies(6),
    listPosts(),
  ])

  const dayJobs = fresh.slice(0, 3)
  // «Свежие вакансии» — другие записи, чтобы не дублировать «Вакансии дня»
  const restJobs = fresh.slice(3, 7)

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

      {dayJobs.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Вакансии дня</h2>
            <Link href="/poisk">
              Смотреть все <IconArrow size={14} />
            </Link>
          </div>
          <div className="rail">
            {dayJobs.map((v) => (
              <Link key={v.id} href={`/${v.city_slug}/vacancy/${v.id}`} className="rail-card">
                {v.image_url ? (
                  <img className="rail-logo" src={v.image_url} alt="" width={34} height={34} loading="lazy" />
                ) : null}
                <span className="rail-money">{money(v)}</span>
                <span className="rail-title">{v.title}</span>
                <span className="rail-meta">
                  {v.company_name} · {v.city_slug === 'rossiya' ? 'по России' : v.city_name}
                </span>
                <span className="rail-foot">
                  <span className="rail-time">{timeAgo(v.published_at)}</span>
                  <span className="rail-go">Подробнее</span>
                </span>
              </Link>
            ))}
            <Link href="/poisk" className="promo-tile has-photo" style={{ backgroundImage: "url('/images/work-warehouse-2.jpg')" }}>
              <span>
                <b>{totals.vacancies >= 100 ? `Более ${new Intl.NumberFormat('ru-RU').format(totals.vacancies)} вакансий` : 'Работа по всей России'}</b>
                <span className="block">Курьеры, склад, торговля, производство, медицина — с фильтрами по городу и графику.</span>
              </span>
              <span className="btn btn-sm">Подобрать</span>
            </Link>
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Популярные направления</h2>
          <Link href="/zarplaty">Сколько платят <IconArrow size={14} /></Link>
        </div>
        <div className="tiles">
          {professions.slice(0, 7).map((p) => (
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
          <Link href="/zarplaty" className="tile">
            <span className="tile-ico">{<IconChart size={22} />}</span>
            <span>
              <b>Зарплаты</b>
              <span>медианы по профессиям</span>
            </span>
          </Link>
          <Link href="/goroda" className="tile">
            <span className="tile-ico">{<IconPin size={22} />}</span>
            <span>
              <b>Города</b>
              <span>работа рядом с домом</span>
            </span>
          </Link>
          <Link href="/poisk" className="tile" style={{ borderStyle: 'dashed', background: 'var(--surface)' }}>
            <span className="tile-ico"><IconArrow size={20} /></span>
            <span>
              <b>Все направления</b>
              <span>полный список вакансий</span>
            </span>
          </Link>
        </div>
      </section>

      {companies.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Компании, которые нанимают</h2>
            <Link href="/poisk">Все вакансии <IconArrow size={14} /></Link>
          </div>
          <div className="rail">
            {companies.slice(0, 3).map((c) => (
              <Link key={c.slug} href={`/company/${c.slug}`} className="company-card">
                <span className="logo-tile logo-tile-mono" style={{ background: monogram(c.name).color }} aria-hidden="true">
                  {monogram(c.name).letter}
                </span>
                <span className="company-info">
                  <b>{c.name}</b>
                  <span className="muted small">
                    {c.vacancies_count} {plural(c.vacancies_count, ['вакансия', 'вакансии', 'вакансий'])}
                  </span>
                </span>
              </Link>
            ))}
            <Link href="/employer" className="promo-tile promo-orange has-photo" style={{ backgroundImage: "url('/images/work-build-2.jpg')" }}>
              <span>
                <b>Хочу в этот блок</b>
                <span className="mt-6 block">Разместите вакансию — покажем соискателям в вашем городе.</span>
              </span>
              <span className="btn btn-sm">Разместить</span>
            </Link>
          </div>
        </section>
      )}

      {restJobs.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Свежие вакансии</h2>
            <Link href="/poisk">Все вакансии <IconArrow size={14} /></Link>
          </div>
          <div className="grid grid-4">
            {restJobs.map((v) => (
              <Link key={v.id} href={`/${v.city_slug}/vacancy/${v.id}`} className="mini">
                {v.image_url ? (
                  <img className="mini-logo" src={v.image_url} alt="" width={26} height={26} loading="lazy" />
                ) : null}
                <span className="money">{money(v)}</span>
                <span className="name">{v.title}</span>
                <span className="where">
                  {v.company_name} · {v.city_slug === 'rossiya' ? 'по России' : v.city_name}
                </span>
              </Link>
            ))}
            <Link href="/poisk" className="mini mini-all">
              <span className="money">Все вакансии</span>
              <span className="name">Подборка по фильтрам</span>
              <span className="where">город, график, зарплата</span>
            </Link>
          </div>
        </section>
      )}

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

      {posts.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Новости и статьи</h2>
            <Link href="/blog">Все материалы <IconArrow size={14} /></Link>
          </div>
          <div className="news-grid">
            {posts.slice(0, 3).map((post, i) => (
              <Link key={post.slug} href={`/blog/${post.slug}`} className="news-card">
                <span
                  className="news-cover"
                  aria-hidden="true"
                  style={{ backgroundImage: `url('${coverFor(post.slug, i)}')` }}
                />
                <b>{post.title}</b>
                <span className="small muted">{post.excerpt}</span>
              </Link>
            ))}
            <Link href="/blog" className="know-card has-cover">
              <span
                className="news-cover know-cover"
                aria-hidden="true"
                style={{ backgroundImage: "url('/images/work-warehouse-3.jpg')" }}
              />
              <b>База знаний</b>
              <span className="small">Как устроиться на вахту, какие документы нужны, сколько платят — короткие разборы без воды.</span>
              <span className="know-tags">
                <span>вахта</span>
                <span>медкнижка</span>
                <span>собеседование</span>
              </span>
              <span className="know-link">Открыть журнал <IconArrow size={13} /></span>
            </Link>
          </div>
        </section>
      )}

      <section className="section">
        <div className="employer-cta">
          <div>
            <h2>Всё для работодателей</h2>
            <p>
              Разместите вакансию и получайте отклики от соискателей вашего города. Без резюме, долгих согласований
              и менеджеров — заявку обрабатываем в тот же день.
            </p>
            <ul className="cta-list">
              <li><IconCheck size={16} /> Показ на странице города и профессии</li>
              <li><IconCheck size={16} /> Отклики приходят на телефон</li>
              <li><IconCheck size={16} /> Правки в вакансии в любой момент</li>
            </ul>
          </div>
          <div className="cta-side">
            <Link href="/employer" className="btn btn-primary btn-block">
              Оставить заявку
            </Link>
            <span className="small">Свяжемся, поможем с текстом и опубликуем.</span>
          </div>
        </div>
      </section>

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
    </div>
  )
}
