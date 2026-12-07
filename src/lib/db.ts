/**
 * Единый доступ к БД.
 *  - DATABASE_URL задан  -> настоящий PostgreSQL через `pg` (прод, docker-compose).
 *  - DATABASE_URL пустой -> встроенный Postgres (PGlite) с данными в PGLITE_DIR (локальная разработка).
 * SQL одинаковый в обоих случаях, поэтому расхождений dev/prod нет.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Row = Record<string, any>

interface Conn {
  query: <T = Row>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>
  exec: (sql: string) => Promise<void>
}

const g = globalThis as unknown as { __db?: Promise<Conn>; __dbReady?: Promise<void> }

async function connect(): Promise<Conn> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg')
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
    return {
      query: (sql, params) => pool.query(sql, params as any[]) as any,
      exec: async (sql) => {
        await pool.query(sql)
      },
    }
  }
  const { PGlite } = await import('@electric-sql/pglite')
  const { mkdirSync } = await import('node:fs')
  const dir = process.env.PGLITE_DIR || './data/pg'
  mkdirSync(dir, { recursive: true })
  const pg = new PGlite(dir)
  await pg.waitReady
  return {
    query: async (sql, params) => {
      const res = await pg.query(sql, params as any[])
      return { rows: res.rows as Row[] }
    },
    exec: async (sql) => {
      await pg.exec(sql)
    },
  } as Conn
}

export function db(): Promise<Conn> {
  if (!g.__db) g.__db = connect()
  return g.__db
}

/** Выполняет SQL схемы (идемпотентно) один раз на процесс. */
export async function ensureSchema(): Promise<void> {
  if (g.__dbReady) return g.__dbReady
  g.__dbReady = (async () => {
    const conn = await db()
    const sql = readFileSync(join(process.cwd(), 'src/db/schema.sql'), 'utf8')
    await conn.exec(sql)
  })()
  return g.__dbReady
}

export async function q<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema()
  const conn = await db()
  const res = await conn.query(sql, params)
  return res.rows as T[]
}

export async function q1<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(sql, params)
  return rows[0] ?? null
}

export async function exec(sql: string, params: unknown[] = []): Promise<void> {
  await ensureSchema()
  const conn = await db()
  await conn.query(sql, params)
}

/** Транзакция: fn получает тот же интерфейс, откат при исключении. */
export async function tx<T>(fn: (c: Conn) => Promise<T>): Promise<T> {
  await ensureSchema()
  const conn = await db()
  await conn.exec('begin')
  try {
    const out = await fn(conn)
    await conn.exec('commit')
    return out
  } catch (e) {
    await conn.exec('rollback')
    throw e
  }
}
