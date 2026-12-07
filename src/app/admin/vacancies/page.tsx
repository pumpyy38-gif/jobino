import Link from 'next/link'
import { q } from '@/lib/db'
import { AdminVacancyActions } from '@/components/AdminVacancyActions'
import { salaryLabel } from '@/lib/ui'
import { fmtDate } from '@/lib/text'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Вакансии — админка', robots: { index: false, follow: false } }

const SOURCE_LABEL: Record<string, string> = {
  direct: 'вручную',
  partner: 'партнёрский фид',
}

export default async function AdminVacanciesPage() {
  const rows = await q<{
    id: string
    title: string
    city_name: string | null
    city_slug: string | null
    company_name: string | null
    source: string
    status: string
    salary_from: number | null
    salary_to: number | null
    salary_period: string
    published_at: string
    image_url: string | null
  }>(
    `select v.id::text as id, v.title, v.source, v.status, v.salary_from, v.salary_to, v.salary_period,
            v.published_at, v.image_url, ci.name as city_name, ci.slug as city_slug, c.name as company_name
     from vacancies v
     left join cities ci on ci.id = v.city_id
     left join companies c on c.id = v.company_id
     order by v.published_at desc, v.id desc
     limit 100`,
  )

  return (
    <div className="container">
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link>
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Вакансии</h1>
          <p className="sub muted" style={{ margin: 0 }}>
            Здесь всё, что на сайте: ваши вакансии и партнёрские фиды. Скрыть можно в один клик.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/admin/links" className="btn btn-outline">
            Ссылки для отклика
          </Link>
          <Link href="/admin/vacancies/new" className="btn btn-primary">
            Добавить вакансию
          </Link>
        </div>
      </div>

      {rows.length === 0 && (
        <div className="empty">
          <h3>Пока ни одной вакансии</h3>
          <p className="muted">Добавьте первую — текст, ссылка и картинка.</p>
          <div className="chips">
            <Link href="/admin/vacancies/new" className="chip">Добавить вакансию</Link>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((v) => {
          const sal = salaryLabel(v)
          const hidden = v.status !== 'active'
          return (
            <div key={v.id} className="card" style={{ display: 'grid', gridTemplateColumns: '56px minmax(0,1fr) auto', gap: 14, alignItems: 'center', opacity: hidden ? 0.55 : 1 }}>
              {v.image_url ? (
                <span className="logo-tile"><img src={v.image_url} alt="" width={56} height={56} /></span>
              ) : (
                <span className="logo-tile logo-tile-mono" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
                  {(v.company_name || '?').slice(0, 1).toUpperCase()}
                </span>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>
                  {v.title}
                  {hidden && <span className="tag" style={{ marginLeft: 8 }}>скрыта</span>}
                </div>
                <div className="small muted">
                  {v.city_name || '—'} · {v.company_name || '—'} · {SOURCE_LABEL[v.source] || v.source} ·{' '}
                  {v.salary_from || v.salary_to ? sal.main : 'без зарплаты'} · {fmtDate(v.published_at)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {v.city_slug && (
                  <Link href={`/${v.city_slug}/vacancy/${v.id}`} className="btn btn-outline btn-sm">
                    Открыть
                  </Link>
                )}
                <AdminVacancyActions id={v.id} status={v.status} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
