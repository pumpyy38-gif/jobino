import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import {
  getCity,
  getProfession,
  listVacancies,
  countVacancies,
  tagCounts,
  salaryStats,
  relatedProfessions,
} from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { FilterChips, Listing } from '@/components/Listing'
import { PROFESSIONS } from '@/lib/professions'
import { FILTER_TAGS, TAGS, TAG_HEADLINE } from '@/lib/ui'
import { professionIntro } from '@/lib/textgen'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, faqLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const PER = 20

function dictEntry(slug: string) {
  return PROFESSIONS.find((p) => p.slug === slug) || null
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; slug: string }>
  searchParams: Promise<{ page?: string; sort?: string }>
}) {
  const { city: citySlug, slug } = await params
  const { page } = await searchParams
  const city = await getCity(citySlug)
  if (!city) return { title: 'Город не найден' }

  if (FILTER_TAGS.includes(slug) || TAGS[slug]) {
    const phrase = TAG_HEADLINE[slug] || TAGS[slug] || slug
    return pageMeta({
      title: `Работа ${phrase} в ${city.prepositional}`,
      description: `Вакансии ${phrase} в ${city.prepositional}: актуальные предложения, зарплаты и графики. Отклик без резюме за минуту.`,
      path: `/${city.slug}/vacancies/${slug}`,
      noindex: Boolean(page && page !== '1'),
    })
  }

  const prof = await getProfession(slug)
  if (!prof) return { title: 'Профессия не найдена' }
  const entry = dictEntry(slug)
  const instr = entry?.instrumental || prof.name.toLowerCase()
  const total = await countVacancies({ cityId: city.id, professionId: prof.id })
  return pageMeta({
    title: `Работа ${instr} в ${city.prepositional} — ${total} вакансий`,
    description: `Вакансии ${instr} в ${city.prepositional}: ${total} предложений с зарплатой и графиком. Медиана зарплат, требования и отклик без резюме.`,
    path: `/${city.slug}/vacancies/${prof.slug}`,
    noindex: Boolean(page && page !== '1'),
  })
}

export default async function ProfessionOrTagPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; slug: string }>
  searchParams: Promise<{ page?: string; sort?: string }>
}) {
  const { city: citySlug, slug } = await params
  const { page: pageQ, sort: sortRaw } = await searchParams
  const sort = sortRaw === 'salary' ? 'salary' : 'date'
  const city = await getCity(citySlug)
  if (!city) notFound()
  const page = Math.max(1, Number(pageQ) || 1)

  const isTag = FILTER_TAGS.includes(slug)
  if (!isTag) {
    const maybeProf = await getProfession(slug)
    if (!maybeProf && TAGS[slug]) return notFound()
    if (!maybeProf) notFound()

    const prof = maybeProf
    const entry = dictEntry(slug)
    const instr = entry?.instrumental || prof.name.toLowerCase()
    const total = await countVacancies({ cityId: city.id, professionId: prof.id })
    // Пустых страниц быть не должно: < 3 вакансий → на страницу города (301).
    if (total < 3) permanentRedirect(`/${city.slug}/vacancies`)

    const [items, counts, stats, related] = await Promise.all([
      listVacancies({ cityId: city.id, professionId: prof.id, page, perPage: PER, sort }),
      tagCounts(city.id, prof.id),
      salaryStats(city.id, prof.id),
      relatedProfessions(city.id, prof.id, 6),
    ])

    const basePath = `/${city.slug}/vacancies/${prof.slug}`
    const intro = professionIntro(city, { name: prof.name, instrumental: instr }, total, stats?.median ?? null)
    const faq = [
      {
        q: `Сколько платят ${entry ? dative(prof.slug) : prof.name} в ${city.prepositional}?`,
        a: stats
          ? `Медиана по вакансиям с указанной зарплатой — ${fmtMoney(stats.median)} ₽ в месяц. Половина предложений выше этой суммы, половина ниже; диапазон серединного сегмента — от ${fmtMoney(stats.p25)} до ${fmtMoney(stats.p75)} ₽.`
          : `Работодатели не всегда указывают сумму в объявлении. Уточняйте зарплату на первом звонке — она зависит от графика, опыта и переработок.`,
      },
      {
        q: 'Нужен ли опыт работы?',
        a: counts['bez-opyta']
          ? `Нет, ${counts['bez-opyta']} ${plural(counts['bez-opyta'], ['вакансия подходит', 'вакансии подходят', 'вакансий подходят'])} без опыта: берут на обучение и ставят в пару к наставнику.`
          : 'В большинстве вакансий опыт не указан — уточните у работодателя. На старте берут чаще с обучением на месте.',
      },
      {
        q: 'Как быстро можно выйти на работу?',
        a: 'Обычно работодатель звонит в течение рабочего дня, а выход возможен через 1–3 дня после собеседования. Медицинская книжка нужна в торговле, общепите и медицине — её оформляют за 2–5 дней.',
      },
      {
        q: 'Отклик платный?',
        a: 'Нет. Отклик бесплатный, резюме не требуется: имя, телефон и согласие на обработку данных. Работодатель перезвонит сам.',
      },
    ]

    return (
      <div className="container">
        <JsonLd
          data={[
            breadcrumbLd([
              { name: 'Главная', path: '/' },
              { name: city.name, path: `/${city.slug}` },
              { name: 'Вакансии', path: `/${city.slug}/vacancies` },
              { name: prof.name, path: basePath },
            ]),
            faqLd(faq),
          ]}
        />
        <Breadcrumbs
          items={[
            { label: city.name, href: `/${city.slug}` },
            { label: 'Вакансии', href: `/${city.slug}/vacancies` },
            { label: prof.name },
          ]}
        />

        <div className="page-head">
          <h1>
            Работа {instr} в {city.prepositional}
          </h1>
          <p className="sub">
            <b>
              {total} {plural(total, ['вакансия', 'вакансии', 'вакансий'])}
            </b>
            {stats ? (
              <>
                {' '}
                · медиана <b>{fmtMoney(stats.median)} ₽</b> в месяц
              </>
            ) : null}
            {' '}· сортировка по зарплате
          </p>
        </div>

        <FilterChips counts={counts} basePath={basePath} />

        <div className="layout">
          <div>
            <Listing items={items} total={total} page={page} perPage={PER} basePath={basePath} emptyCitySlug={city.slug} sort={sort} />

            <section className="section">
              <div className="prose">
                {intro.map((p, i) => (
                  <p key={i} className="muted">
                    {p}
                  </p>
                ))}
              </div>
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
            {stats && (
              <div className="card">
                <h3>Зарплата</h3>
                <div className="tabular" style={{ fontSize: 26, fontWeight: 600, marginTop: 4 }}>
                  {fmtMoney(stats.median)} ₽
                </div>
                <div className="small muted">медиана в месяц</div>
                <div className="small muted" style={{ marginTop: 8 }}>
                  половина вакансий с указанной зарплатой — от {fmtMoney(stats.p25)} до {fmtMoney(stats.p75)} ₽
                </div>
                <Link href={`/${city.slug}/salary/${prof.slug}`} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 12 }}>
                  Статистика зарплат
                </Link>
              </div>
            )}

            {related.length > 0 && (
              <div className="card">
                <h3>Похожие профессии</h3>
                <div className="side-list">
                  {related.map((r) => (
                    <Link key={r.slug} href={`/${city.slug}/vacancies/${r.slug}`}>
                      <span>{r.name}</span>
                      <span className="count">{r.cnt}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="card">
              <h3>Все вакансии</h3>
              <div className="side-list">
                <Link href={`/${city.slug}/vacancies`}>
                  <span>В {city.prepositional}</span>
                  <span className="count">{city.vacancies_count}</span>
                </Link>
                <Link href="/poisk">
                  <span>По всей России</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    )
  }

  // ---- Страница тега: «Работа вахтой в Ижевске» ----
  const tag = slug
  const phrase = TAG_HEADLINE[tag] || TAGS[tag] || tag
  const [items, total, counts] = await Promise.all([
    listVacancies({ cityId: city.id, tag, page, perPage: PER, sort }),
    countVacancies({ cityId: city.id, tag }),
    tagCounts(city.id),
  ])
  const basePath = `/${city.slug}/vacancies`
  const descriptive = total
    ? `Сейчас ${city.prepositional} ${total} ${plural(total, ['вакансия', 'вакансии', 'вакансий'])} ${phrase}. Условия указаны работодателем: смотрите график, оплату и требования в карточке — если чего-то нет, спросите на звонке.`
    : `Подходящих вакансий сейчас нет, но список обновляется каждый день. Посмотрите все вакансии города или подпишитесь на поиск по России.`

  return (
    <div className="container">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Главная', path: '/' },
          { name: city.name, path: `/${city.slug}` },
          { name: 'Вакансии', path: basePath },
          { name: `Работа ${phrase}`, path: `${basePath}/${tag}` },
        ])}
      />
      <Breadcrumbs
        items={[
          { label: city.name, href: `/${city.slug}` },
          { label: 'Вакансии', href: basePath },
          { label: `Работа ${phrase}` },
        ]}
      />

      <div className="page-head">
        <h1>
          Работа {phrase} в {city.prepositional}
        </h1>
        <p className="sub">
          {total} {plural(total, ['вакансия', 'вакансии', 'вакансий'])} с этим условием
        </p>
      </div>

      <FilterChips counts={counts} basePath={basePath} active={tag} />

      <p className="muted" style={{ maxWidth: 760, marginBottom: 18 }}>
        {descriptive}
      </p>

      <Listing
        items={items}
        total={total}
        page={page}
        perPage={PER}
        basePath={`${basePath}/${tag}`}
        emptyCitySlug={city.slug}
        emptyTitle="Сейчас таких вакансий нет"
        sort={sort}
      />
    </div>
  )
}

function dative(slug: string): string {
  const e = PROFESSIONS.find((p) => p.slug === slug)
  return e ? e.dative : 'соискателям'
}
