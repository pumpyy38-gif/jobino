import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCity, cityProfessions } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { fmtMoney, plural } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'
import { IconArrow } from '@/components/Icons'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params
  const city = await getCity(slug)
  if (!city) return { title: 'Город не найден' }
  return pageMeta({
    title: `Зарплаты в ${city.prepositional} по профессиям`,
    description: `Медианные зарплаты в ${city.prepositional}: сколько платят курьерам, водителям, продавцам, сварщикам и другим специалистам. Данные по актуальным вакансиям.`,
    path: `/${city.slug}/salary`,
  })
}

export default async function CitySalaryPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params
  const city = await getCity(slug)
  if (!city) notFound()

  const profs = (await cityProfessions(city.id, 40)).filter((p) => p.median)

  return (
    <div className="container">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Главная', path: '/' },
          { name: city.name, path: `/${city.slug}` },
          { name: 'Зарплаты', path: `/${city.slug}/salary` },
        ])}
      />
      <Breadcrumbs items={[{ label: city.name, href: `/${city.slug}` }, { label: 'Зарплаты' }]} />

      <div className="page-head">
        <h1>Зарплаты в {city.prepositional}</h1>
        <p className="sub">
          Медианы по {profs.length} {plural(profs.length, ['профессии', 'профессиям', 'профессиям'])} — по вакансиям, где
          работодатель указал сумму. Медиана честнее среднего: половина предложений выше, половина ниже.
        </p>
      </div>

      {profs.length ? (
        <div className="grid grid-3">
          {profs.map((p) => (
            <Link key={p.slug} href={`/${city.slug}/salary/${p.slug}`} className="card card-link">
              <div className="small muted">{p.name}</div>
              <div className="tabular" style={{ fontSize: 24, fontWeight: 600, margin: '2px 0' }}>
                {fmtMoney(p.median)} ₽
              </div>
              <div className="small muted" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  {p.cnt} {plural(p.cnt, ['вакансия', 'вакансии', 'вакансий'])}
                </span>
                <IconArrow size={14} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Пока мало данных по зарплатам</h3>
          <p className="muted">Мы считаем медианы, когда в городе есть хотя бы три вакансии с указанной зарплатой.</p>
          <div className="chips">
            <Link href={`/${city.slug}/vacancies`} className="chip">
              Все вакансии города
            </Link>
            <Link href="/zarplaty" className="chip">
              Зарплаты по России
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
