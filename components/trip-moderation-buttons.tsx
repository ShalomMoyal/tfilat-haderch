'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setTripStatus } from '@/app/actions/trips'

export function TripModerationButtons({
  id,
  status,
}: {
  id: string
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE'
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function moderate(nextStatus: 'ACTIVE' | 'REJECTED' | 'INACTIVE') {
    startTransition(async () => {
      setError('')
      const result = await setTripStatus(id, nextStatus)
      if ('error' in result) {
        setError(result.error ?? 'Could not update the trip status.')
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="grid gap-2">
      {status !== 'ACTIVE' && <button type="button" disabled={pending} onClick={() => moderate('ACTIVE')} className="rounded-full bg-[#183f52] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">Approve</button>}
      {status !== 'REJECTED' && <button type="button" disabled={pending} onClick={() => moderate('REJECTED')} className="rounded-full border border-[#efd1ca] px-3 py-2 text-xs font-semibold text-[#a94f40] disabled:opacity-60">Reject</button>}
      {status !== 'INACTIVE' && <button type="button" disabled={pending} onClick={() => moderate('INACTIVE')} className="rounded-full border border-[#dfe5e0] px-3 py-2 text-xs font-semibold disabled:opacity-60">Deactivate</button>}
      {error && <p role="alert" className="text-xs text-[#a94f40]">{error}</p>}
    </div>
  )
}
