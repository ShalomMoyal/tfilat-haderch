'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { deleteTrip } from '@/app/actions/trips'

export function TripDeleteButton({ id }: { id: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function removeTrip() {
    if (!window.confirm('Delete this trip? This cannot be undone.')) return
    startTransition(async () => {
      setError('')
      const result = await deleteTrip(id)
      if ('error' in result) {
        setError(result.error ?? 'Could not delete the trip.')
        return
      }
      router.refresh()
    })
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={removeTrip} className="rounded-full border border-[#efd1ca] px-3 py-2 text-xs font-semibold text-[#a94f40] disabled:opacity-60">
        {pending ? 'Deleting...' : 'Delete'}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-[#a94f40]">{error}</p>}
    </div>
  )
}
