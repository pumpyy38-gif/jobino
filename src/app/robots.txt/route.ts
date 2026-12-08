import { SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export function GET() {
  const host = SITE_URL.replace(/^https?:\/\//, '')
  const body = `User-agent: *
Allow: /
Disallow: /go/
Disallow: /api/
Disallow: /admin
Disallow: /poisk?*
Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid&from

Sitemap: ${SITE_URL}/sitemap.xml
Host: ${host}
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
