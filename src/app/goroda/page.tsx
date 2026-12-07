import { listAllCities, siteTotals } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { CityList } from '@/components/CityList'
import { plural } from '@/lib/text'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: 'Города — работа по всей России',
  description:
    'Выберите город и смотрите вакансии, медианы зарплат и популярные профессии. Поиск города в одну строку.',
  path: '/goroda',
})

export default async function CitiesPage() {
  const [cities, totals] = await Promise.all([listAllCities(), siteTotals()])

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Города' }]} />

      <div className="page-head">
        <h1>Где ищете работу?</h1>
        <p className="sub">
          {totals.vacancies} {plural(totals.vacancies, ['вакансия', 'вакансии', 'вакансий'])} в {cities.length}{' '}
          {plural(cities.length, ['городе', 'городах', 'городах'])}. Начните вводить название — список сузится сам.
        </p>
      </div>

      <CityList cities={cities.map((c) => ({ name: c.name, slug: c.slug, vacancies_count: c.vacancies_count }))} />
    </div>
  )
}
