import { NextResponse } from 'next/server'
import { q } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Ближайший город по координатам: /api/cities/near?lat=56.85&lon=53.2 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const lat = Number(url.searchParams.get('lat'))
  const lon = Number(url.searchParams.get('lon'))

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ city: null }, { status: 400 })
  }

  const rows = await q<{ name: string; slug: string; d: number }>(
    `select name, slug,
            ((lat - $1) * (lat - $1) + ((lon - $2) * cos(radians($1))) * ((lon - $2) * cos(radians($1)))) as d
     from cities
     where lat is not null and lon is not null and is_active
     order by d asc
     limit 1`,
    [lat, lon],
  )

  if (!rows.length) return NextResponse.json({ city: null })

  // Больше ~1.2° по широте (≈130 км) — считаем, что город не определён
  const distance = Math.sqrt(Number(rows[0].d))
  if (distance > 1.2) return NextResponse.json({ city: null, distanceKm: Math.round(distance * 111) })

  return NextResponse.json({
    city: { name: rows[0].name, slug: rows[0].slug },
    distanceKm: Math.round(distance * 111),
  })
}
