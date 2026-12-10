import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getVacancy, similarVacancies, getCity } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { VacancyList } from '@/components/VacancyCard'
import { ApplyForm } from '@/components/ApplyForm'
import { salaryLabel, TAGS, monogram } from '@/lib/ui'
import { fmtDate, plural, timeAgo, truncate } from '@/lib/text'
import { Article } from '@/lib/md'
import { ShareRow } from '@/components/ShareRow'
import { JsonLd, breadcrumbLd, jobPostingLd, pageMeta, abs } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const PROVIDER_LABEL: Record<string, string> = {
  pampadu: 'Pampadu',
  leads: 'Leads.su',
  workle: 'Workle Pro',
  direct: 'работодателя',
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; id: string }> }) {
  const { id } = await params
  const v = await getVacancy(id)
  if (!v) return { title: 'Вакансия не найдена' }
  const sal = salaryLabel(v)
  return pageMeta({
    title: `${v.title} — ${sal.main}${sal.period ? ` ${sal.period}` : ''}, ${v.city_name}`,
    description: truncate(
      `${v.company_name || 'Работодатель'}, ${v.city_name}. ${v.title}. ${sal.main} ${sal.period}. ${v.description.replace(/\s+/g, ' ')}`,
      180,
    ),
    path: `/${v.city_slug}/vacancy/${v.id}`,
  })
}

export default async function VacancyPage({ params }: { params: Promise<{ city: string; id: string }> }) {
  const { city: citySlug, id } = await params
  const v = await getVacancy(id)
  if (!v) notFound()

  // Город в URL должен совпадать с городом вакансии — иначе канонический адрес.
  const city = await getCity(citySlug)
  if (!city) notFound()

  const [similar] = await Promise.all([similarVacancies({ city_id: v.city_id, profession_id: v.profession_id, id: v.id }, 6)])
  const sal = salaryLabel(v)
  const tags = v.tags || []
  const url = `/${v.city_slug}/vacancy/${v.id}`

  return (
    <div className="container">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Главная', path: '/' },
            { name: v.city_name || '', path: `/${v.city_slug}` },
            { name: 'Вакансии', path: `/${v.city_slug}/vacancies` },
            { name: v.title, path: url },
          ]),
          jobPostingLd({
            title: v.title,
            description: v.description,
            published_at: v.published_at,
            city_name: v.city_name,
            company_name: v.company_name,
            salary_from: v.salary_from,
            salary_to: v.salary_to,
            salary_period: v.salary_period,
            url: abs(url),
            employment: v.employment,
            id: v.id,
          }),
        ]}
      />

      <Breadcrumbs
        items={[
          { label: v.city_name || city.name, href: `/${v.city_slug}` },
          { label: 'Вакансии', href: `/${v.city_slug}/vacancies` },
          { label: truncate(v.title, 40) },
        ]}
      />

      <div className="layout">
        <div>
          <div className="page-head" style={{ marginBottom: 16 }}>
            <div
              className="vac-salary tabular"
              style={{
                fontSize: v.salary_from || v.salary_to ? 32 : 20,
                fontWeight: 700,
                color: v.salary_from || v.salary_to ? 'var(--money)' : 'var(--muted)',
              }}
            >
              {sal.main} {sal.period && <span className="period" style={{ fontSize: 15, fontWeight: 500, color: 'var(--muted)' }}>{sal.period}</span>}
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 6 }}>
              {v.image_url ? (
                <span className="logo-tile logo-lg">
                  <img src={v.image_url} alt={v.company_name || ''} width={64} height={64} />
                </span>
              ) : (
                <span className="logo-tile logo-lg logo-tile-mono" aria-hidden="true" style={{ background: monogram(v.company_name).color }}>
                  {monogram(v.company_name).letter}
                </span>
              )}
              <h1 style={{ fontSize: 26 }}>{v.title}</h1>
            </div>
            <p className="sub" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {v.company_slug ? <Link href={`/company/${v.company_slug}`}>{v.company_name}</Link> : v.company_name}
              <span className="muted">·</span>
              <span>{v.city_slug === 'rossiya' ? 'по всей России' : v.city_name}</span>
              <span className="muted">·</span>
              <span className="muted">опубликовано {fmtDate(v.published_at)}</span>
            </p>
          </div>

          <div className="chips" style={{ marginBottom: 20 }}>
            {v.schedule && <span className="chip">{v.schedule}</span>}
            {v.employment && <span className="chip">{v.employment}</span>}
            {v.experience && <span className="chip">{v.experience}</span>}
            {v.provider_code && <span className="tag tag-accent">Партнёрское предложение</span>}
            {tags.map((t) => (
              <Link key={t} href={`/${v.city_slug}/vacancies/${v.profession_slug}/${t}`} className="chip">
                {TAGS[t] || t}
              </Link>
            ))}
          </div>

          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 17, marginBottom: 10 }}>Описание вакансии</h2>
            <div className="prose" style={{ fontSize: 15.5 }}>
              <Article body={v.description} />
            </div>
          </div>

          <div className="note" style={{ marginTop: 16 }}>
            Вакансия размещена работодателем или партнёром сайта. {' '}
            {v.url_original ? (
              <a href={v.url_original} rel="nofollow noopener" target="_blank">
                Первоисточник
              </a>
            ) : (
              'Источник — открытые данные'
            )}
            . {v.profession_name ? (
              <>
                Похожие предложения:{' '}
                <Link href={`/${v.city_slug}/vacancies/${v.profession_slug}`}>{v.profession_name} в {v.city_prepositional || v.city_name}</Link>
              </>
            ) : null}
          </div>

          <ShareRow url={abs(url)} title={`${v.title} — ${v.company_name || 'работа'}, ${v.city_name}`} />

          {similar.length > 0 && (
            <section className="section">
              <h2 style={{ marginBottom: 12 }}>Похожие вакансии</h2>
              <VacancyList items={similar} showCity={false} />
            </section>
          )}
        </div>

        <aside className="side" id="apply">
          <div className="card">
            <h3>Откликнуться</h3>
            {v.provider_code || v.url_original ? (
              <>
                <p className="small muted" style={{ margin: '4px 0 12px' }}>
                  {v.provider_code
                    ? `Партнёрское предложение. Отклик оформляется на стороне ${PROVIDER_LABEL[v.provider_code] || 'партнёра'} — анкета займёт минуту.`
                    : 'Отклик оформляется на сайте работодателя — форма займёт минуту.'}
                </p>
                <Link href={`/go/v${v.id}`} className="btn btn-primary btn-block">
                  Перейти к отклику
                </Link>
                <p className="small muted" style={{ marginTop: 8 }}>
                  Отклик бесплатный. Мы передадим партнёру метку источника, чтобы ваш отклик не потерялся.
                </p>
              </>
            ) : (
              <>
                <p className="small muted" style={{ margin: '4px 0 12px' }}>
                  {v.company_name} перезвонит в течение рабочего дня
                </p>
                <ApplyForm vacancyId={v.id} cityName={v.city_name || ''} vacancyTitle={v.title} />
              </>
            )}
          </div>

          <div className="card">
            <h3>О вакансии</h3>
            <div className="side-list">
              <span style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 8px' }}>
                <span className="muted">Город</span>
                <span>{v.city_slug === 'rossiya' ? 'по всей России' : v.city_name}</span>
              </span>
              {v.schedule && (
                <span style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 8px' }}>
                  <span className="muted">График</span>
                  <span>{v.schedule}</span>
                </span>
              )}
              {v.employment && (
                <span style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 8px' }}>
                  <span className="muted">Занятость</span>
                  <span>{v.employment}</span>
                </span>
              )}
              <span style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 8px' }}>
                <span className="muted">Обновлено</span>
                <span>{timeAgo(v.published_at)}</span>
              </span>
            </div>
          </div>

          <div className="card">
            <h3>Сколько платят рядом</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              Медиана по профессии в городе и все вакансии — в одном разделе.
            </p>
            {v.profession_slug && (
              <Link href={`/${v.city_slug}/salary/${v.profession_slug}`} className="btn btn-outline btn-sm btn-block" style={{ marginTop: 10 }}>
                Статистика зарплат
              </Link>
            )}
          </div>
        </aside>
      </div>

      <div className="sticky-cta">
        {v.provider_code ? (
          <Link href={`/go/v${v.id}`} className="btn btn-primary">
            Перейти к отклику
          </Link>
        ) : (
          <a href="#apply" className="btn btn-primary">
            Откликнуться
          </a>
        )}
      </div>
    </div>
  )
}
