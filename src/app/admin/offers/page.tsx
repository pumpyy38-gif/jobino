import Link from 'next/link'
import { q } from '@/lib/db'
import { OffersEditor, type OfferRow } from '@/components/OffersEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Партнёрские ссылки', robots: { index: false, follow: false } }

export default async function AdminOffersPage() {
  const offers = await q<OfferRow>(
    `select o.id, o.title, o.provider_code, o.payout, o.landing_url, o.is_active,
            (select count(*)::int from vacancies v where v.provider_code = o.provider_code and v.external_id = 'partner:' || o.provider_code || ':' || o.external_id) as vacancies
     from offers o order by o.payout desc`,
  )

  return (
    <div className="container">
      <p className="small muted" style={{ marginBottom: 8 }}>
        <Link href="/admin">← в админку</Link>
      </p>
      <h1 style={{ marginBottom: 6 }}>Партнёрские ссылки</h1>
      <p className="sub muted" style={{ maxWidth: 760, marginBottom: 18 }}>
        Вставьте свою ссылку из кабинета Pampadu напротив оффера и нажмите «Сохранить». Вакансия сразу начнёт вести на
        ваш трекинг (subid подставится автоматически). Пустое поле — оффер работает на публичную страницу Pampadu.
      </p>

      <OffersEditor offers={offers} />
    </div>
  )
}
