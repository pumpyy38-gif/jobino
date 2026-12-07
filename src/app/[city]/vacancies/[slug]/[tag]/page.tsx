import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { getCity, getProfession, listVacancies, countVacancies, salaryStats } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { Listing } from '@/components/Listing'
import { PROFESSIONS } from '@/lib/professions'
import { FILTER_TAGS, TAGS } from '@/lib/ui'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const PER = 20

/** Как тег звучит рядом с профессией: «Работа курьером без опыта». */
const INLINE: Record<string, string> = {
  vahta: 'вахтовым методом',
  podrabotka: 'на подработке',
  'bez-opyta': 'без опыта',
  's-prozhivaniem': 'с проживанием',
  udalyonka: 'удалённо',
  'ezhednevnaya-oplata': 'с ежедневной оплатой',
  pochasovaya: 'с почасовой оплатой',
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; slug: string; tag: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { city: citySlug, slug, tag } = await params
  const { page } = await searchParams
  const city = await getCity(citySlug)
  const prof = await getProfession(slug)
  if (!city || !prof || !FILTER_TAGS.includes(tag)) return { title: 'Страница не найдена' }
  const entry = PROFESSIONS.find((p) => p.slug === slug)
  const instr = entry?.instrumental || prof.name.toLowerCase()
  const phrase = INLINE[tag] || TAGS[tag] || tag
  return pageMeta({
    title: `${prof.name} ${phrase} — работа в ${city.prepositional}`,
    description: `Вакансии ${instr} ${phrase} в ${city.prepositional}: ${prof.vacancies_count} предложений по России. Зарплаты, график, требования — отклик без резюме.`,
    path: `/${city.slug}/vacancies/${prof.slug}/${tag}`,
    noindex: Boolean(page && page !== '1'),
  })
}

export default async function ProfessionTagPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; slug: string; tag: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { city: citySlug, slug, tag } = await params
  const { page: pageRaw } = await searchParams
  if (!FILTER_TAGS.includes(tag)) notFound()

  const city = await getCity(citySlug)
  const prof = await getProfession(slug)
  if (!city || !prof) notFound()

  const page = Math.max(1, Number(pageRaw) || 1)
  const total = await countVacancies({ cityId: city.id, professionId: prof.id, tag })
  if (total < 3) permanentRedirect(`/${city.slug}/vacancies/${prof.slug}`)

  const [items, stats] = await Promise.all([
    listVacancies({ cityId: city.id, professionId: prof.id, tag, page, perPage: PER }),
    salaryStats(city.id, prof.id),
  ])

  const entry = PROFESSIONS.find((p) => p.slug === slug)
  const instr = entry?.instrumental || prof.name.toLowerCase()
  const phrase = INLINE[tag] || TAGS[tag] || tag
  const basePath = `/${city.slug}/vacancies/${prof.slug}`

  return (
    <div className="container">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Главная', path: '/' },
          { name: city.name, path: `/${city.slug}` },
          { name: 'Вакансии', path: `/${city.slug}/vacancies` },
          { name: prof.name, path: basePath },
          { name: `Работа ${phrase}`, path: `${basePath}/${tag}` },
        ])}
      />
      <Breadcrumbs
        items={[
          { label: city.name, href: `/${city.slug}` },
          { label: 'Вакансии', href: `/${city.slug}/vacancies` },
          { label: prof.name, href: basePath },
          { label: `Работа ${phrase}` },
        ]}
      />

      <div className="page-head">
        <h1>
          Работа {instr} {phrase} в {city.prepositional}
        </h1>
        <p className="sub">
          {total} {plural(total, ['вакансия', 'вакансии', 'вакансий'])}
          {stats ? (
            <>
              {' '}
              · медиана <b>{fmtMoney(stats.median)} ₽</b> в месяц
            </>
          ) : null}
        </p>
      </div>

      <div className="chips" style={{ marginBottom: 16 }}>
        <Link href={basePath} className="chip">
          Все вакансии профессии
        </Link>
        {FILTER_TAGS.filter((t) => t !== tag).map((t) => (
          <Link key={t} href={`${basePath}/${t}`} className="chip">
            {TAGS[t]}
          </Link>
        ))}
      </div>

      <div className="layout">
        <div>
          <Listing
            items={items}
            total={total}
            page={page}
            perPage={PER}
            basePath={`${basePath}/${tag}`}
            emptyCitySlug={city.slug}
            emptyTitle="Таких вакансий сейчас нет"
          />
        </div>
        <aside className="side">
          <div className="card">
            <h3>{prof.name}</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              Все предложения профессии в {city.prepositional} — {prof.vacancies_count} по России.
            </p>
            <Link href={basePath} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>
              Смотреть без фильтра
            </Link>
          </div>
          {stats && (
            <div className="card">
              <h3>Зарплата</h3>
              <div className="tabular" style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>
                {fmtMoney(stats.median)} ₽
              </div>
              <div className="small muted">медиана по профессии в городе</div>
              <Link href={`/${city.slug}/salary/${prof.slug}`} className="small" style={{ display: 'inline-block', marginTop: 10 }}>
                Подробная статистика
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
