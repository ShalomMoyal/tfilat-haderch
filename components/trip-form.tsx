'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createTrip, updateTrip } from '@/app/actions/trips'
import type { TripLocation } from './trip-types'

export type TripFormInitial = {
  id: string
  title: string
  description: string | null
  countryId: string | null
  cityId: string | null
  imageUrl: string | null
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE'
}

export function TripForm({
  locations,
  initial,
  isAdmin = false,
}: {
  locations: TripLocation[]
  initial?: TripFormInitial
  isAdmin?: boolean
}) {
  const router = useRouter()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [countryId, setCountryId] = useState(initial?.countryId ?? '')
  const [cityId, setCityId] = useState(initial?.cityId ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const country = locations.find((item) => item.id === countryId)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const input = { title, description, countryId, cityId, imageUrl }
      const result = initial ? await updateTrip(initial.id, input) : await createTrip(input)
      if ('error' in result) {
        setError(result.error ?? 'Could not save the trip. Please try again.')
        return
      }
      if (initial) {
        router.push(isAdmin ? `/admin/trips/${initial.id}` : '/dashboard/trips')
      } else if ('id' in result) {
        router.push(`/dashboard/trips/${result.id}/edit`)
      }
      router.refresh()
    } catch {
      setError('Could not save the trip. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {error && <p role="alert" className="rounded-xl bg-[#fdf3f0] px-4 py-3 text-sm text-[#a64f3f]">{error}</p>}
      <label className="grid gap-2 text-sm font-semibold">
        Trip title
        <input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={150} className="rounded-xl border border-[#dfe5e0] px-4 py-3 font-normal" />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Description
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} rows={5} className="rounded-xl border border-[#dfe5e0] px-4 py-3 font-normal" />
      </label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">
          Country
          <select value={countryId} onChange={(event) => { setCountryId(event.target.value); setCityId('') }} className="rounded-xl border border-[#dfe5e0] px-4 py-3 font-normal">
            <option value="">No country selected</option>
            {locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          City
          <select value={cityId} onChange={(event) => setCityId(event.target.value)} disabled={!country} className="rounded-xl border border-[#dfe5e0] px-4 py-3 font-normal disabled:bg-[#f7f7f2]">
            <option value="">No city selected</option>
            {country?.cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
          </select>
        </label>
      </div>
      <label className="grid gap-2 text-sm font-semibold">
        Cover image URL
        <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} maxLength={2000} placeholder="https://example.com/image.jpg" className="rounded-xl border border-[#dfe5e0] px-4 py-3 font-normal" />
      </label>
      {initial?.status === 'ACTIVE' && !isAdmin && <p className="text-sm text-[#718489]">Saving changes will return this trip to pending for administrator approval.</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-[#183f52] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? 'Saving...' : initial ? 'Save trip details' : 'Create trip'}
      </button>
    </form>
  )
}
