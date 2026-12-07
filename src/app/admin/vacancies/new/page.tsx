import Link from 'next/link'
import { q } from '@/lib/db'
import { AdminVacancyForm } from '@/components/AdminVacancyForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Новая вакансия', robots: { index: false, follow: false } }

export default async function NewVacancyPage() {
  const [cities, professions] = await Promise.all([
    q<{ name: string }>(`select name from cities where vacancies_count > 0 or slug = 'rossiya' order by vacancies_count desc limit 60`),
    q<{ slug: string; name: string }>(`select slug, name from professions where slug <> 'raznoe' order by is_popular desc, name asc`),
  ])

  return (
    <div className="container" style={{ maxWidth: 880 }}>
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link> · <Link href="/admin/vacancies">все вакансии</Link>
      </p>
      <h1 style={{ marginBottom: 6 }}>Новая вакансия</h1>
      <p className="sub muted" style={{ marginBottom: 18 }}>
        Заполните текст, вставьте свою ссылку для отклика и загрузите картинку с компьютера. Вакансия появится на
        сайте сразу после публикации.
      </p>

      <div className="card">
        <AdminVacancyForm
          cities={cities.map((c) => c.name)}
          professions={professions.map((p) => ({ value: p.slug, label: p.name }))}
        />
      </div>
    </div>
  )
}
