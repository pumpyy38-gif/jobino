import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPost, listPosts, latestVacancies } from '@/lib/queries'
import { Breadcrumbs } from '@/components/Site'
import { Article } from '@/lib/md'
import { VacancyList } from '@/components/VacancyCard'
import { fmtDate } from '@/lib/text'
import { JsonLd, breadcrumbLd, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: 'Статья не найдена' }
  return pageMeta({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
  })
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  const [others, fresh] = await Promise.all([listPosts(), latestVacancies(4)])

  return (
    <div className="container">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Главная', path: '/' },
            { name: 'Журнал', path: '/blog' },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: post.excerpt,
            datePublished: new Date(post.published_at).toISOString().slice(0, 10),
            author: { '@type': 'Organization', name: 'JOBINO' },
            publisher: { '@type': 'Organization', name: 'JOBINO' },
          },
        ]}
      />
      <Breadcrumbs items={[{ label: 'Журнал', href: '/blog' }, { label: post.title }]} />

      <div className="layout">
        <article>
          <h1 style={{ fontSize: 30, maxWidth: 760 }}>{post.title}</h1>
          <p className="small muted" style={{ margin: '8px 0 20px' }}>
            {fmtDate(post.published_at)} · {post.excerpt}
          </p>
          <Article body={post.body} />
          <div className="note" style={{ marginTop: 24 }}>
            Не нашли ответ? Посмотрите <Link href="/zarplaty">медианы зарплат по профессиям</Link> или сразу
            откликнитесь на <Link href="/poisk">подходящую вакансию</Link>.
          </div>
        </article>

        <aside className="side">
          <div className="card">
            <h3>Другие статьи</h3>
            <div className="side-list">
              {others
                .filter((p) => p.slug !== post.slug)
                .slice(0, 5)
                .map((p) => (
                  <Link key={p.slug} href={`/blog/${p.slug}`}>
                    <span>{p.title}</span>
                  </Link>
                ))}
            </div>
          </div>
          <div className="card">
            <h3>Свежие вакансии</h3>
            <div className="side-list">
              {fresh.map((v) => (
                <Link key={v.id} href={`/${v.city_slug}/vacancy/${v.id}`}>
                  <span>{v.title}</span>
                  <span className="count">{v.city_name}</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <section className="section">
        <h2 style={{ marginBottom: 12 }}>Вакансии, которые подойдут</h2>
        <VacancyList items={fresh} />
      </section>
    </div>
  )
}
