import Link from 'next/link'
import { q } from '@/lib/db'
import { decryptPhone } from '@/lib/security'
import { fmtMoney, fmtDate } from '@/lib/text'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Админка', robots: { index: false, follow: false } }

async function loadStats() {
  const totals = await q<Record<string, string>>(`
    select
      (select count(*) from vacancies where status='active') as vacancies,
      (select count(*) from cities where vacancies_count > 0) as cities,
      (select count(*) from clicks) as clicks,
      (select count(*) from clicks where created_at > now() - interval '24 hours') as clicks_day,
      (select count(*) from leads) as leads,
      (select count(*) from leads where created_at > now() - interval '24 hours') as leads_day,
      (select count(*) from leads where status='confirmed') as confirmed,
      (select coalesce(sum(payout),0) from leads where status='confirmed') as revenue,
      (select count(*) from employer_requests) as employer_requests
  `)
  const providers = await q<Record<string, string>>(`
    select c.provider_code,
           count(*)::int as clicks,
           (select count(*) from leads l where l.provider_code = c.provider_code)::int as leads
    from clicks c where c.provider_code is not null group by c.provider_code order by clicks desc
  `)
  const recentLeads = await q<Record<string, string>>(`
    select l.id, l.name, l.phone_enc, l.status, l.payout, l.created_at,
           v.title as vacancy, ci.name as city
    from leads l left join vacancies v on v.id = l.vacancy_id left join cities ci on ci.id = l.city_id
    order by l.created_at desc limit 20
  `)
  const topPages = await q<Record<string, string>>(`
    select path, count(*)::int as clicks from clicks where path is not null group by path order by clicks desc limit 15
  `)
  const requests = await q<Record<string, string>>(`
    select company, contact_name, phone, city, message, created_at from employer_requests order by created_at desc limit 10
  `)
  return { totals: totals[0] || {}, providers, recentLeads, topPages, requests }
}

const th = { textAlign: 'left' as const, padding: '8px 10px', borderBottom: '1px solid var(--border)', fontSize: 13, color: 'var(--muted)', fontWeight: 500 }
const td = { padding: '8px 10px', borderBottom: '1px solid var(--border)', fontSize: 14 }

export default async function AdminPage() {
  const { totals, providers, recentLeads, topPages, requests } = await loadStats()
  const t = (k: string) => Number(totals[k] || 0)

  const cards = [
    ['Вакансий', t('vacancies')],
    ['Городов', t('cities')],
    ['Кликов (сутки)', t('clicks_day')],
    ['Кликов всего', t('clicks')],
    ['Анкет (сутки)', t('leads_day')],
    ['Анкет всего', t('leads')],
    ['Подтверждено', t('confirmed')],
    ['Начислено, ₽', fmtMoney(t('revenue'))],
  ]

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 style={{ marginBottom: 6 }}>Админка</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/admin/vacancies/new" className="btn btn-primary btn-sm">Добавить вакансию</Link>
          <Link href="/admin/vacancies" className="btn btn-outline btn-sm">Все вакансии</Link>
          <Link href="/admin/links" className="btn btn-outline btn-sm">Ссылки для отклика</Link>
          <Link href="/admin/offers" className="btn btn-outline btn-sm">Партнёрские ссылки</Link>
        </div>
      </div>
      <p className="small muted" style={{ marginBottom: 20 }}>
        Вакансии, клики, отклики и деньги. Данные живые, без кэша.
      </p>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        {cards.map(([label, value]) => (
          <div className="card" key={String(label)}>
            <div className="small muted">{label}</div>
            <div className="tabular" style={{ fontSize: 22, fontWeight: 600 }}>
              {typeof value === 'number' ? new Intl.NumberFormat('ru-RU').format(value) : value}
            </div>
          </div>
        ))}
      </div>

      <section className="section" style={{ marginTop: 0 }}>
        <h2 style={{ marginBottom: 10 }}>По партнёрским сетям</h2>
        {providers.length ? (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={th}>Сеть</th>
                  <th style={th}>Клики</th>
                  <th style={th}>Анкеты</th>
                  <th style={th}>Конверсия</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((p) => (
                  <tr key={p.provider_code}>
                    <td style={td}>{p.provider_code}</td>
                    <td style={td}>{p.clicks}</td>
                    <td style={td}>{p.leads}</td>
                    <td style={td}>{Number(p.clicks) ? `${((Number(p.leads) / Number(p.clicks)) * 100).toFixed(1)}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="note">
            Пока нет кликов по партнёрским ссылкам. Клики фиксируются на /go/&lt;id&gt;, офферы добавляются в таблицу
            offers (см. README, раздел «Партнёрский слой»).
          </div>
        )}
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Последние отклики</h2>
        {recentLeads.length ? (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={th}>Дата</th>
                  <th style={th}>Имя</th>
                  <th style={th}>Телефон</th>
                  <th style={th}>Вакансия</th>
                  <th style={th}>Город</th>
                  <th style={th}>Статус</th>
                  <th style={th}>Выплата</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((l) => {
                  const phone = l.phone_enc ? decryptPhone(l.phone_enc) : null
                  const masked = phone ? `${phone.slice(0, 5)}***${phone.slice(-2)}` : '—'
                  return (
                    <tr key={l.id}>
                      <td style={td}>{fmtDate(l.created_at)}</td>
                      <td style={td}>{l.name}</td>
                      <td style={td} className="tabular">{masked}</td>
                      <td style={td}>{(l.vacancy || '—').slice(0, 40)}</td>
                      <td style={td}>{l.city || '—'}</td>
                      <td style={td}>{l.status}</td>
                      <td style={td}>{fmtMoney(Number(l.payout))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="note">Откликов пока нет. Форма отклика пишет в таблицу leads, телефон хранится в зашифрованном виде.</div>
        )}
      </section>

      <div className="layout">
        <section>
          <h2 style={{ marginBottom: 10 }}>Страницы по кликам</h2>
          {topPages.length ? (
            <div className="card">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  {topPages.map((p) => (
                    <tr key={p.path}>
                      <td style={td}>{p.path}</td>
                      <td style={{ ...td, textAlign: 'right' }} className="tabular">
                        {p.clicks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="note">Кликов пока нет.</div>
          )}
        </section>

        <aside className="side">
          <div className="card">
            <h3>Заявки работодателей ({t('employer_requests')})</h3>
            {requests.length ? (
              <div className="side-list">
                {requests.map((r, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 500 }}>{r.company || r.contact_name}</div>
                    <div className="small muted">
                      {r.phone} · {r.city || 'город не указан'}
                    </div>
                    {r.message && <div className="small muted">{r.message.slice(0, 80)}</div>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted" style={{ marginTop: 6 }}>
                Пока нет заявок на размещение вакансий.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
