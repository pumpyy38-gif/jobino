import { NextResponse } from 'next/server'
import { q1 } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const row = await q1<{ v: string; c: string }>(
      `select (select count(*) from vacancies where status='active') as v, (select count(*) from cities) as c`,
    )
    return NextResponse.json({ ok: true, vacancies: Number(row?.v ?? 0), cities: Number(row?.c ?? 0), ts: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 })
  }
}
