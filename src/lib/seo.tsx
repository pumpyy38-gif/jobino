import type { Metadata } from 'next'

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
export const SITE_NAME = process.env.SITE_NAME || 'JOBINO'

export function abs(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function pageMeta({
  title,
  description,
  path,
  noindex,
}: {
  title: string
  description: string
  path: string
  noindex?: boolean
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: abs(path) },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: abs(path),
      siteName: SITE_NAME,
      locale: 'ru_RU',
      type: 'website',
    },
  }
}

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: abs('/icon.svg'),
    description: 'Агрегатор вакансий по всей России: рабочие специальности, склад, производство, торговля, медицина и офис.',
  }
}

export function breadcrumbLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  }
}

export function jobPostingLd(v: {
  title: string
  description: string
  published_at: string | Date
  city_name: string | null
  company_name: string | null
  salary_from: number | null
  salary_to: number | null
  salary_period: string
  url: string
  employment?: string | null
}) {
  const unit = v.salary_period === 'hour' ? 'HOUR' : v.salary_period === 'shift' ? 'DAY' : 'MONTH'
  const salary: Record<string, unknown> = {
    '@type': 'MonetaryAmount',
    currency: 'RUB',
    value: {
      '@type': 'QuantitativeValue',
      ...(v.salary_from ? { minValue: v.salary_from } : {}),
      ...(v.salary_to ? { maxValue: v.salary_to } : {}),
      unitText: unit,
    },
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: v.title,
    description: v.description.slice(0, 4000),
    datePosted: new Date(v.published_at).toISOString().slice(0, 10),
    employmentType: v.employment === 'Частичная занятость' ? 'PART_TIME' : 'FULL_TIME',
    hiringOrganization: { '@type': 'Organization', name: v.company_name || 'Работодатель' },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressCountry: 'RU', addressLocality: v.city_name || 'Россия' },
    },
    ...(v.salary_from || v.salary_to ? { baseSalary: salary } : {}),
    url: v.url,
    directApply: true,
  }
}

export function faqLd(items: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  }
}

export function JsonLd({ data }: { data: unknown | unknown[] }) {
  const list = Array.isArray(data) ? data : [data]
  return (
    <>
      {list.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />
      ))}
    </>
  )
}
