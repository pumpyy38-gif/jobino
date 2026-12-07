import Link from 'next/link'

export function Pagination({
  page,
  total,
  perPage,
  makeHref,
}: {
  page: number
  total: number
  perPage: number
  makeHref: (page: number) => string
}) {
  const pages = Math.ceil(total / perPage)
  if (pages <= 1) return null

  const window = 2
  const list: number[] = []
  for (let p = Math.max(1, page - window); p <= Math.min(pages, page + window); p++) list.push(p)
  if (!list.includes(1)) list.unshift(1)
  if (!list.includes(pages)) list.push(pages)

  return (
    <nav className="pagination" aria-label="Страницы выдачи">
      {page > 1 ? (
        <Link href={makeHref(page - 1)} rel="prev" aria-label="Предыдущая страница">
          ←
        </Link>
      ) : (
        <span className="is-disabled">←</span>
      )}
      {list.map((p, i) => (
        <span key={p} style={{ display: 'contents' }}>
          {i > 0 && p - list[i - 1] > 1 && <span className="is-disabled">…</span>}
          {p === page ? (
            <span className="is-current" aria-current="page">
              {p}
            </span>
          ) : (
            <Link href={makeHref(p)}>{p}</Link>
          )}
        </span>
      ))}
      {page < pages ? (
        <Link href={makeHref(page + 1)} rel="next" aria-label="Следующая страница">
          →
        </Link>
      ) : (
        <span className="is-disabled">→</span>
      )}
    </nav>
  )
}
