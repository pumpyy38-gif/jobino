import Link from 'next/link'
import { notFound } from 'next/navigation'
import { q, q1 } from '@/lib/db'
import { AdminVacancyForm } from '@/components/AdminVacancyForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Редактирование вакансии', robots: { index: false, follow: false } }

export default async function EditVacancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const vacancyId = Number(id)
  if (!vacancyId) notFound()

  const v = await q1<{
    id: string
    title: string
    description: string
    schedule: string | null
    salary_from: number | null
    salary_to: number | null
    salary_period: string
    url_original: string | null
    city_name: string | null
    company_name: string | null
    profession_slug: string | null
    image_url: string | null
  }>(
    `select v.id::text as id, v.title, v.description, v.schedule, v.salary_from, v.salary_to, v.salary_period,
            v.url_original, v.image_url, ci.name as city_name, c.name as company_name, p.slug as profession_slug
     from vacancies v
     left join cities ci on ci.id = v.city_id
     left join companies c on c.id = v.company_id
     left join professions p on p.id = v.profession_id
     where v.id = $1`,
    [vacancyId],
  )

  if (!v) notFound()

  const [cities, professions] = await Promise.all([
    q<{ name: string }>(`select name from cities where vacancies_count > 0 or slug = 'rossiya' order by vacancies_count desc limit 60`),
    q<{ slug: string; name: string }>(`select slug, name from professions where slug <> 'raznoe' order by is_popular desc, name asc`),
  ])

  return (
    <div className="container" style={{ maxWidth: 880 }}>
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link> · <Link href="/admin/vacancies">все вакансии</Link>
      </p>
      <h1 style={{ marginBottom: 6 }}>Редактирование вакансии</h1>
      <p className="sub muted" style={{ marginBottom: 18 }}>
        Изменения появятся на сайте сразу после сохранения. Ссылка для отклика — это адрес, куда ведёт кнопка
        «Откликнуться» на странице вакансии.
      </p>

      <div className="card">
        <AdminVacancyForm
          vacancyId={v.id}
          cities={cities.map((c) => c.name)}
          professions={professions.map((p) => ({ value: p.slug, label: p.name }))}
          initial={{
            title: v.title,
            company: v.company_name || '',
            city: v.city_name || '',
            salary_from: v.salary_from ? String(v.salary_from) : '',
            salary_to: v.salary_to ? String(v.salary_to) : '',
            salary_period: v.salary_period || 'month',
            profession: v.profession_slug || '',
            schedule: v.schedule || '',
            description: v.description,
            link: v.url_original || '',
          }}
        />
      </div>
    </div>
  )
}
