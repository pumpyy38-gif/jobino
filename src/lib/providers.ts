/**
 * Партнёрский слой: единый интерфейс для CPA-сетей.
 * Новая сеть = один объект в PROVIDERS (плюс строка в .env с токеном постбэка).
 */
export interface Offer {
  providerCode: string
  externalId: string
  title: string
  payout: number
  payoutType: 'lead' | 'confirmed' | 'hire'
  landingUrl: string
  professionSlug?: string | null
  citySlug?: string | null
}

export interface Postback {
  clickId: string
  status: 'new' | 'sent' | 'confirmed' | 'rejected'
  payout: number
  raw: Record<string, unknown>
}

export interface OfferProvider {
  code: string
  title: string
  /** Куда вести пользователя: добавляем subid и подпись. */
  buildTrackingUrl(offer: Offer, clickId: string): string
  /** Разбор постбэка сети. */
  parsePostback(q: Record<string, string>): Postback | null
  /** Токен из окружения — проверка подлинности постбэка. */
  token(): string
}

function withParams(base: string, params: Record<string, string>): string {
  try {
    const url = new URL(base)
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
    return url.toString()
  } catch {
    const sep = base.includes('?') ? '&' : '?'
    return `${base}${sep}${new URLSearchParams(params).toString()}`
  }
}

function generic(status: string): 'new' | 'sent' | 'confirmed' | 'rejected' {
  const s = status.toLowerCase()
  if (['confirmed', 'approved', 'paid', 'success', 'accept'].includes(s)) return 'confirmed'
  if (['rejected', 'declined', 'cancel', 'fraud', 'trash'].includes(s)) return 'rejected'
  if (['sent', 'in_progress', 'hold'].includes(s)) return 'sent'
  return 'new'
}

export const PROVIDERS: Record<string, OfferProvider> = {
  pampadu: {
    code: 'pampadu',
    title: 'Pampadu',
    token: () => process.env.POSTBACK_TOKEN_PAMPADU || '',
    buildTrackingUrl: (offer, clickId) => withParams(offer.landingUrl, { subid: clickId, sub_id: clickId, utm_source: 'jobino' }),
    parsePostback: (params) => {
      const clickId = params.subid || params.sub_id || params.click_id
      if (!clickId) return null
      return {
        clickId,
        status: generic(params.status || params.state || ''),
        payout: Number(params.payout || params.reward || 0) || 0,
        raw: params,
      }
    },
  },
  leads: {
    code: 'leads',
    title: 'Leads.su',
    token: () => process.env.POSTBACK_TOKEN_LEADS || '',
    buildTrackingUrl: (offer, clickId) => withParams(offer.landingUrl, { aff_sub1: clickId, subid: clickId, utm_source: 'jobino' }),
    parsePostback: (params) => {
      const clickId = params.aff_sub1 || params.subid || params.click_id
      if (!clickId) return null
      return {
        clickId,
        status: generic(params.status || ''),
        payout: Number(params.payment || params.payout || 0) || 0,
        raw: params,
      }
    },
  },
  workle: {
    code: 'workle',
    title: 'Workle Pro',
    token: () => process.env.POSTBACK_TOKEN_WORKLE || '',
    buildTrackingUrl: (offer, clickId) => withParams(offer.landingUrl, { sub_id: clickId, utm_source: 'jobino' }),
    parsePostback: (params) => {
      const clickId = params.sub_id || params.click_id
      if (!clickId) return null
      return {
        clickId,
        status: generic(params.status || ''),
        payout: Number(params.amount || params.payout || 0) || 0,
        raw: params,
      }
    },
  },
}

/** Универсальный трекер: подходит для своих ссылок и сетей без адаптера. */
export const GENERIC_PROVIDER: OfferProvider = {
  code: 'generic',
  title: 'Партнёр',
  token: () => process.env.POSTBACK_TOKEN_GENERIC || '',
  buildTrackingUrl: (offer, clickId) =>
    withParams(offer.landingUrl, { subid: clickId, sub_id: clickId, utm_source: 'jobino' }),
  parsePostback: (params) => {
    const clickId = params.subid || params.sub_id || params.click_id
    if (!clickId) return null
    return {
      clickId,
      status: generic(params.status || ''),
      payout: Number(params.amount || params.payout || 0) || 0,
      raw: params,
    }
  },
}

export function provider(code: string): OfferProvider | null {
  // Неизвестная сеть или своя ссылка — всё равно подставляем клик и метку источника
  return PROVIDERS[code] || GENERIC_PROVIDER
}
