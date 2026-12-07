import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface GeoResult {
  city: string
  region: string
  lat: number | null
  lon: number | null
}

function clientIp(req: Request): string {
  // X-Real-IP ставит наш nginx ($remote_addr) — его нельзя подделать снаружи.
  // X-Forwarded-For берём последним значением: первые может прислать клиент.
  const real = (req.headers.get('x-real-ip') || '').trim()
  if (real) return real
  const forwarded = (req.headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean)
  return forwarded.length ? forwarded[forwarded.length - 1] : ''
}

function isPrivate(ip: string): boolean {
  if (!ip) return true
  if (ip === '::1' || ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.')) return true
  const m = ip.match(/^172\.(\d+)\./)
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true
  if (ip.startsWith('169.254.') || ip.startsWith('fc') || ip.startsWith('fd')) return true
  return false
}

async function lookup(ip: string): Promise<GeoResult | null> {
  // 1) ipwho.is — без ключа, отдаёт город и регион
  try {
    const res = await fetch(`https://ipwho.is/${ip}?fields=success,city,region,country_code,latitude,longitude`, {
      signal: AbortSignal.timeout(3500),
      headers: { 'User-Agent': 'JOBINO/1.0' },
    })
    const json = await res.json()
    if (json?.success && json?.country_code === 'RU' && json?.city) {
      return {
        city: String(json.city),
        region: String(json.region || ''),
        lat: Number.isFinite(Number(json.latitude)) ? Number(json.latitude) : null,
        lon: Number.isFinite(Number(json.longitude)) ? Number(json.longitude) : null,
      }
    }
    if (json?.success) return null
  } catch {
    /* пробуем следующий сервис */
  }

  // 2) ip-api.com — резервный
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,countryCode,city,regionName,lat,lon&lang=ru`, {
      signal: AbortSignal.timeout(3500),
    })
    const json = await res.json()
    if (json?.status === 'success' && json?.countryCode === 'RU' && json?.city) {
      return {
        city: String(json.city),
        region: String(json.regionName || ''),
        lat: Number.isFinite(Number(json.lat)) ? Number(json.lat) : null,
        lon: Number.isFinite(Number(json.lon)) ? Number(json.lon) : null,
      }
    }
  } catch {
    /* нет данных */
  }

  return null
}

/** Определение города посетителя по IP (для автоподстановки региона). */
export async function GET(req: Request) {
  const ip = clientIp(req)
  if (isPrivate(ip)) return NextResponse.json({ city: null, reason: 'private-ip' })

  const geo = await lookup(ip)
  return NextResponse.json(
    { city: geo?.city ?? null, region: geo?.region ?? null, lat: geo?.lat ?? null, lon: geo?.lon ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
