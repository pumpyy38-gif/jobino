'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AdminVacancyActions({ id, status }: { id: string; status: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const hidden = status !== 'active'

  async function toggle() {
    setBusy(true)
    await fetch(`/api/admin/vacancies?id=${id}&action=${hidden ? 'restore' : 'hide'}`, { method: 'DELETE' })
    setBusy(false)
    router.refresh()
  }

  async function remove() {
    if (!confirm('Удалить вакансию навсегда? Восстановить будет нельзя.')) return
    setBusy(true)
    await fetch(`/api/admin/vacancies?id=${id}&permanent=1`, { method: 'DELETE' })
    setBusy(false)
    router.refresh()
  }

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Link href={`/admin/vacancies/${id}/edit`} className="btn btn-outline btn-sm">
        Изменить
      </Link>
      <button className="btn btn-outline btn-sm" onClick={toggle} disabled={busy}>
        {busy ? '…' : hidden ? 'Вернуть' : 'Скрыть'}
      </button>
      <button className="btn btn-outline btn-sm" onClick={remove} disabled={busy} style={{ color: '#b42318', borderColor: '#f3c6c2' }}>
        Удалить
      </button>
    </div>
  )
}
