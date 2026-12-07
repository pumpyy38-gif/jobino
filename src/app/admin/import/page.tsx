import Link from 'next/link'
import { ImportForm } from '@/components/ImportForm'
import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Импорт фидов', robots: { index: false, follow: false } }

export default async function AdminImportPage() {
  const [stats] = await q<Record<string, string>>(`select
    (select count(*) from vacancies where status='active') as active,
    (select count(*) from vacancies where status='active' and source='partner') as partner,
    (select count(*) from offers) as offers,
    (select count(*) from cities where vacancies_count > 0) as cities`)

  return (
    <div className="container">
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link>
      </p>
      <h1 style={{ marginBottom: 6 }}>Импорт партнёрских фидов</h1>
      <p className="sub muted" style={{ marginBottom: 18 }}>
        Вставьте ссылку на фид Pampadu/Leads.su или JSON выгрузки. Вакансии создаются только из партнёрских
        источников и сразу попадают в выдачу, на страницы городов и в sitemap.
      </p>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="small muted">Активных вакансий</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>{stats?.active ?? 0}</div>
        </div>
        <div className="card">
          <div className="small muted">Из партнёрских фидов</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>{stats?.partner ?? 0}</div>
        </div>
        <div className="card">
          <div className="small muted">Офферов</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>{stats?.offers ?? 0}</div>
        </div>
        <div className="card">
          <div className="small muted">Городов с вакансиями</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>{stats?.cities ?? 0}</div>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 680 }}>
        <ImportForm />
      </div>

      <div className="note" style={{ marginTop: 20, maxWidth: 680 }}>
        Формат понимает «сырые» выгрузки сетей: id/name/link/payout/geo/salary. Одна заявка с несколькими городами
        превращается в отдельную вакансию на каждый город. Если у оффера нет города — он пропускается (вакансия без
        города не может попасть на страницу города).
      </div>
    </div>
  )
}
