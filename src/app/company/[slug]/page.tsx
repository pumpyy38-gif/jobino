import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCompany, companyVacancies } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { VacancyList } from '@/components/VacancyCard'
import { IconBuilding } from '@/components/Icons'
import { plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = await getCompany(slug)
  if (!company) return { title: 'Компания не найдена' }
  return pageMeta({
    title: `${company.name} — вакансии компании`,
    description: `Актуальные вакансии компании ${company.name}: ${company.vacancies_count} предложений с зарплатой и графиком. Отклик без резюме.`,
    path: `/company/${company.slug}`,
    noindex: company.vacancies_count === 0,
  })
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = await getCompany(slug)
  if (!company) notFound()

  const vacancies = await companyVacancies(company.id, 50)

  return (
    <div className="container">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Главная', path: '/' },
          { name: 'Компании', path: '/goroda' },
          { name: company.name, path: `/company/${company.slug}` },
        ])}
      />
      <Breadcrumbs items={[{ label: company.name }]} />

      <div className="page-head">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: 'var(--muted)' }}>
            <IconBuilding size={26} />
          </span>
          {company.name}
        </h1>
        <p className="sub">
          {company.vacancies_count} {plural(company.vacancies_count, ['вакансия', 'вакансии', 'вакансий'])}
          {company.inn ? ` · ИНН ${company.inn}` : ''}
        </p>
      </div>

      {company.description && <p className="muted" style={{ maxWidth: 760 }}>{company.description}</p>}

      <section className="section" style={{ marginTop: 22 }}>
        {vacancies.length ? (
          <VacancyList items={vacancies} />
        ) : (
          <div className="empty">
            <h3>Сейчас открытых вакансий нет</h3>
            <p className="muted">Посмотрите другие предложения в городе или по профессии.</p>
            <div className="chips">
              <Link href="/poisk" className="chip">
                Поиск вакансий
              </Link>
              <Link href="/goroda" className="chip">
                Все города
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
