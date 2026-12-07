import { readFileSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

/** Отдаёт картинки, загруженные из админки. */
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params
  if (!/^[a-f0-9-]{8,}\.(png|jpg|jpeg|webp)$/i.test(name)) return new NextResponse('Not found', { status: 404 })

  const file = join(process.cwd(), 'data/uploads', name)
  if (!existsSync(file)) return new NextResponse('Not found', { status: 404 })

  const body = readFileSync(file)
  return new NextResponse(body, {
    headers: {
      'Content-Type': TYPES[extname(name).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
