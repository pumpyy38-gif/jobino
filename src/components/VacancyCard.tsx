import Link from 'next/link'
import { salaryLabel, TAGS, monogram } from '@/lib/ui'
import { timeAgo, plural, capFirst } from '@/lib/text'
import type { VacancyListItem } from '@/lib/queries'

function tagClass(tag: string) {
  if (tag === 'bez-opyta' || tag === 's-prozhivaniem') return 'tag tag-ok'
  if (tag === 'vahta' || tag === 'udalyonka') return 'tag tag-accent'
  return 'tag'
}

export function VacancyCard({
  v,
  href,
  showCity = true,
  applyLabel = 'Откликнуться',
}: {
  v: VacancyListItem
  href?: string
  showCity?: boolean
  applyLabel?: string
}) {
  const salary = salaryLabel(v)
  const hasSalary = Boolean(v.salary_from || v.salary_to)
  const url = href || `/${v.city_slug}/vacancy/${v.id}`
  const partner = Boolean((v as VacancyListItem & { provider_code?: string | null }).provider_code)
  const tags = (v.tags || []).slice(0, 4)

  return (
    <article className="vac">
      {v.image_url ? (
        <span className="logo-tile">
          <img src={v.image_url} alt="" width={56} height={56} loading="lazy" />
        </span>
      ) : (
        <span className="logo-tile logo-tile-mono" aria-hidden="true" style={{ background: monogram(v.company_name).color }}>
          {monogram(v.company_name).letter}
        </span>
      )}
      <div className="vac-main">
        {hasSalary ? (
          <div className="vac-salary tabular">
            {salary.main} {salary.period && <span className="period">{salary.period}</span>}
          </div>
        ) : null}
        <h3 className="vac-title">
          <Link href={url}>{capFirst(v.title)}</Link>
        </h3>
        {!hasSalary && <div className="vac-nosal">зарплата по договорённости</div>}
        <div className="vac-meta">
          {v.company_name && (
            <span>
              {v.company_slug ? <Link href={`/company/${v.company_slug}`}>{v.company_name}</Link> : v.company_name}
            </span>
          )}
          {showCity && v.city_name && <span>{v.city_slug === 'rossiya' ? 'По всей России' : v.city_name}</span>}
          {v.schedule && <span>{v.schedule}</span>}
        </div>
        {(tags.length > 0 || partner) && (
          <div className="vac-tags">
            {partner && <span className="tag tag-line">Без резюме</span>}
            {tags.map((t) => (
              <span key={t} className={tagClass(t)}>
                {TAGS[t] || t}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="vac-side">
        <span className="vac-date">{timeAgo(v.published_at)}</span>
        <Link href={partner ? `/go/v${v.id}` : url} className="btn btn-primary btn-sm btn-apply" aria-label={`${applyLabel}: ${v.title}`}>
          {applyLabel}
        </Link>
      </div>
    </article>
  )
}

export function VacancyList({ items, showCity = true }: { items: VacancyListItem[]; showCity?: boolean }) {
  if (!items.length) return null
  return (
    <div className="vac-list">
      {items.map((v) => (
        <VacancyCard key={v.id} v={v} showCity={showCity} />
      ))}
    </div>
  )
}

export function CountLine({ n, what }: { n: number; what: 'вакансия' | 'профессия' | 'компания' }) {
  const forms: Record<string, [string, string, string]> = {
    вакансия: ['вакансия', 'вакансии', 'вакансий'],
    профессия: ['профессия', 'профессии', 'профессий'],
    компания: ['компания', 'компании', 'компаний'],
  }
  return (
    <span>
      {new Intl.NumberFormat('ru-RU').format(n)} {plural(n, forms[what])}
    </span>
  )
}
