import Link from 'next/link'
import { q } from '@/lib/db'
import { LinksEditor } from '@/components/LinksEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ссылки для отклика', robots: { index: false, follow: false } }

const PROVIDER: Record<string, string> = {
  pampadu: 'Pampadu',
  leads: 'Leads.su',
  workle: 'Workle Pro',
  direct: 'ваша вакансия',
}

export default async function AdminLinksPage() {
  const rows = await q<{
    id: string
    title: string
    city_name: string | null
    provider_code: string | null
    url_original: string | null
    status: string
  }>(
    `select v.id::text as id, v.title, v.url_original, v.provider_code, v.status, ci.name as city_name
     from vacancies v
     left join cities ci on ci.id = v.city_id
     order by (v.url_original is null) desc, v.published_at desc
     limit 200`,
  )

  const items = rows.map((r) => ({
    id: r.id,
    title: r.title,
    city: r.city_name,
    provider: r.provider_code ? PROVIDER[r.provider_code] || r.provider_code : null,
    url: r.url_original || '',
    active: r.status === 'active',
  }))

  const empty = items.filter((r) => !r.url).length

  return (
    <div className="container">
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link> · <Link href="/admin/vacancies">все вакансии</Link>
      </p>

      <h1 style={{ marginBottom: 6 }}>Ссылки для кнопки «Откликнуться»</h1>
      <p className="sub muted" style={{ maxWidth: 760 }}>
        Вставьте партнёрскую ссылку напротив вакансии и нажмите «Сохранить все ссылки». Кнопка на странице вакансии
        начнёт вести на этот адрес с подставленным идентификатором клика. Пустое поле — показывается форма отклика на
        сайте.
      </p>

      <p className="small muted" style={{ margin: '10px 0 18px' }}>
        Всего вакансий: <b>{items.length}</b>{' '}
        {empty > 0 ? `· без ссылки: ${empty}` : '· у всех есть ссылка'}
      </p>

      {items.length === 0 ? (
        <div className="empty">
          <h3>Вакансий пока нет</h3>
          <p className="muted">Сначала добавьте вакансию — потом вернитесь сюда за ссылкой.</p>
          <div className="chips">
            <Link href="/admin/vacancies/new" className="chip">
              Добавить вакансию
            </Link>
          </div>
        </div>
      ) : (
        <LinksEditor rows={items} />
      )}
    </div>
  )
}
