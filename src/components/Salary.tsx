import { fmtMoney, monthLabel } from '@/lib/text'

/** Полоса p25–p75 с медианой. Без JS: позиции считаются на сервере в процентах. */
export function SalaryRangeBar({ p25, median, p75, min, max }: { p25: number; median: number; p75: number; min: number; max: number }) {
  const span = Math.max(1, max - min)
  const left = ((p25 - min) / span) * 100
  const right = ((p75 - min) / span) * 100
  const mid = ((median - min) / span) * 100
  return (
    <div>
      <div className="salary-range" role="img" aria-label={`Диапазон зарплат: от ${fmtMoney(p25)} до ${fmtMoney(p75)} рублей, медиана ${fmtMoney(median)}`}>
        <i style={{ left: `${Math.max(0, Math.min(100, left))}%`, width: `${Math.max(2, Math.min(100, right - left))}%` }} />
        <i
          style={{
            left: `${Math.max(0, Math.min(100, mid))}%`,
            width: 3,
            transform: 'translateX(-1px)',
            background: '#0b2ea8',
          }}
        />
      </div>
      <div className="salary-scale tabular">
        <span>{fmtMoney(min)} ₽</span>
        <span>
          медиана <b style={{ color: 'var(--text)' }}>{fmtMoney(median)} ₽</b>
        </span>
        <span>{fmtMoney(max)} ₽</span>
      </div>
    </div>
  )
}

export function MonthlyBars({ data }: { data: Array<{ month: string; median: number; count: number }> }) {
  if (!data.length) return null
  const ordered = [...data].reverse()
  const max = Math.max(...ordered.map((d) => d.median))
  return (
    <div className="bars" aria-hidden="true">
      {ordered.map((d) => (
        <div className="bar" key={d.month}>
          <i style={{ height: `${Math.max(6, Math.round((d.median / max) * 100))}%` }} title={`${monthLabel(d.month + '-01')}: ${fmtMoney(d.median)} ₽`} />
          <b>{monthLabel(d.month + '-01')}</b>
        </div>
      ))}
    </div>
  )
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="small muted">{label}</div>
      <div className="tabular" style={{ fontSize: 22, fontWeight: 600, marginTop: 2 }}>
        {value}
      </div>
      {hint && <div className="small muted" style={{ marginTop: 2 }}>{hint}</div>}
    </div>
  )
}
