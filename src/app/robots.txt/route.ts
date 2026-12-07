import { SITE_URL } from '@/lib/seo'

export const dynamic = 'force-static'

export function GET() {
  const body = `User-agent: *
Allow: /
Disallow: /go/
Disallow: /api/
Disallow: /admin
Disallow: /poisk?*
Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid

Sitemap: ${SITE_URL}/sitemap.xml
Host: ${SITE_URL.replace(/^https?:\/\//, '')}
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
