import Link from 'next/link'
import { listPosts } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { fmtDate } from '@/lib/text'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

/** Обложка по теме статьи — чтобы фото совпадало с содержанием. */
function coverFor(slug: string, idx: number): string {
  const m: [string, string][] = [
    ['medsestr', '/images/work-med-2.jpg'],
    ['medknizhka', '/images/work-med-2.jpg'],
    ['sklad', '/images/work-warehouse-2.jpg'],
    ['sobesedovanie', '/images/work-warehouse-2.jpg'],
    ['voditel', '/images/work-build-2.jpg'],
    ['vahta', '/images/work-warehouse-3.jpg'],
    ['zarplat', '/images/work-warehouse-2.jpg'],
    ['kurer', '/images/work-courier-2.jpg'],
    ['podrabotka', '/images/work-courier-2.jpg'],
    ['ryadom', '/images/work-shop-2.jpg'],
  ]
  for (const [key, img] of m) if (slug.includes(key)) return img
  return COVERS[idx % COVERS.length]
}

const COVERS = [
  '/images/work-warehouse-2.jpg',
  '/images/work-shop-2.jpg',
  '/images/work-med-2.jpg',
  '/images/work-build-2.jpg',
  '/images/work-courier-2.jpg',
]

export const metadata = pageMeta({
  title: 'Журнал — как искать работу и сколько платят',
  description:
    'Практические статьи о поиске работы: вахта без опыта, ставки курьеров, медицинская книжка, подработка на выходные, собеседование в магазине.',
  path: '/blog',
})

export default async function BlogPage() {
  const posts = await listPosts()
  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Журнал' }]} />
      <div className="page-head">
        <h1>Журнал</h1>
        <p className="sub">Как искать работу, читать объявления и не терять деньги на первом месте.</p>
      </div>

      {posts.length ? (
        <div className="grid grid-2">
          {posts.map((p, idx) => (
            <article key={p.slug} className="card card-link post-card">
              <span
                className={`post-cover post-cover-${(idx % 4) + 1}`}
                aria-hidden="true"
                style={{
                  backgroundImage: `url('${coverFor(p.slug, idx)}')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
              <div className="small muted">{fmtDate(p.published_at)}</div>
              <h2 style={{ fontSize: 20, margin: '4px 0 6px' }}>
                <Link href={`/blog/${p.slug}`}>{p.title}</Link>
              </h2>
              <p className="muted small">{p.excerpt}</p>
              <Link href={`/blog/${p.slug}`} className="small" style={{ fontWeight: 500 }}>
                Читать
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Статьи скоро появятся</h3>
          <p className="muted">Пока смотрите вакансии и зарплаты по профессиям.</p>
        </div>
      )}
    </div>
  )
}
