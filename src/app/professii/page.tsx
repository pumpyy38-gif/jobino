import Link from 'next/link'
import { q } from '@/lib/db'
import { Breadcrumbs } from '@/components/Site'
import { pageMeta } from '@/lib/seo'
import { plural } from '@/lib/text'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: 'Профессии: сколько платят и кого берут без опыта',
  description:
    'Справочник профессий с медианными зарплатами по России: склад, доставка, торговля, производство, медицина, офис. Требования, график и вакансии по каждой специальности.',
  path: '/professii',
})

export default async function ProfessionsPage() {
  const rows = await q<{ slug: string; name: string; n: number; med: number | null }>(
    `select p.slug, p.name, count(v.id)::int as n,
            percentile_cont(0.5) within group (
              order by (coalesce(v.salary_from, v.salary_to) + coalesce(v.salary_to, v.salary_from)) / 2
                       * case v.salary_period when 'hour' then 165 when 'shift' then 21 when 'day' then 21 else 1 end
            ) as med
     from professions p
     join vacancies v on v.profession_id = p.id and v.status = 'active'
     group by p.slug, p.name
     having count(v.id) > 0
     order by count(v.id) desc, p.name`,
  )

  const fmt = (n: number) => n.toLocaleString('ru-RU')

  return (
    <div className="wrap">
      <Breadcrumbs items={[{ label: 'Профессии', href: '/professii' }]} />
      <h1>Профессии: сколько платят и кого берут</h1>
      <p className="lead">
        Собрали специальности, по которым сейчас есть вакансии: медианная зарплата по стране, города и условия.
        Данные пересчитываются по активным объявлениям.
      </p>

      <div className="section">
        <div className="cards-grid" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {rows.map((r) => (
            <Link key={r.slug} href={`/professii/${r.slug}`} className="card" style={{ display: 'block', textDecoration: 'none' }}>
              <b>{r.name}</b>
              <div className="small muted" style={{ marginTop: 6 }}>
                {r.n} {plural(r.n, ['вакансия', 'вакансии', 'вакансий'])}{r.med ? ` · медиана ${fmt(Math.round(Number(r.med)))} ₽` : ''}
              </div>
            </Link>
          ))}
        </div>
      </div>

      <section className="section">
        <h2>Как пользоваться справочником</h2>
        <p className="muted">
          Откройте профессию — там свежие вакансии, распределение зарплат и города, где идёт набор. Если профессии нет в
          списке, воспользуйтесь <Link href="/poisk">поиском по всем вакансиям</Link>.
        </p>
      </section>
    </div>
  )
}
