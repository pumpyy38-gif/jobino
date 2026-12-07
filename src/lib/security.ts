import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from 'node:crypto'

const SALT = process.env.HASH_SALT || 'jobino-default-salt'
const KEY = scryptSync(process.env.PHONE_KEY || 'dev-phone-key-change-me', SALT, 32)

/** +7XXXXXXXXXX или null. Принимаем 8..., 7..., 10 цифр, любые разделители. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('8')) return `+7${digits.slice(1)}`
  if (digits.length === 11 && digits.startsWith('7')) return `+${digits}`
  if (digits.length === 10) return `+7${digits}`
  return null
}

export function sha256(value: string): string {
  return createHash('sha256').update(`${SALT}:${value}`).digest('hex')
}

export function hashPhone(phone: string): string {
  return sha256(`phone:${phone}`)
}

export function hashIp(ip: string): string {
  return sha256(`ip:${ip}`)
}

/** Шифрование телефона: AES-256-GCM, ключ из окружения (152-ФЗ: в базе только шифротекст). */
export function encryptPhone(phone: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', KEY, iv)
  const enc = Buffer.concat([cipher.update(phone, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64')
}

export function decryptPhone(blob: string): string | null {
  try {
    const buf = Buffer.from(blob, 'base64')
    const iv = buf.subarray(0, 12)
    const tag = buf.subarray(12, 28)
    const data = buf.subarray(28)
    const decipher = createDecipheriv('aes-256-gcm', KEY, iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || '0.0.0.0'
}
