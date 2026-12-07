'use client'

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

  return (
    <button className="btn btn-outline btn-sm" onClick={toggle} disabled={busy}>
      {busy ? '…' : hidden ? 'Вернуть' : 'Скрыть'}
    </button>
  )
}
