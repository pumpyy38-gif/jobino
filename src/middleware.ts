import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/** Простая защита админки: HTTP Basic из .env (ADMIN_USER / ADMIN_PASSWORD). */
export function middleware(req: NextRequest) {
  const user = process.env.ADMIN_USER
  const pass = process.env.ADMIN_PASSWORD
  if (!user || !pass) {
    return new NextResponse('Админка не настроена: задайте ADMIN_USER и ADMIN_PASSWORD в .env', { status: 503 })
  }

  const header = req.headers.get('authorization') || ''
  if (header.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6))
      const idx = decoded.indexOf(':')
      const u = decoded.slice(0, idx)
      const p = decoded.slice(idx + 1)
      if (u === user && p === pass) return NextResponse.next()
    } catch {
      /* некорректный заголовок — ниже вернём 401 */
    }
  }

  return new NextResponse('Требуется авторизация', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="admin", charset="UTF-8"' },
  })
}

export const config = { matcher: ['/admin', '/admin/:path*', '/api/admin/:path*'] }
