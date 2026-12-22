'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  addAccommodation,
  addRecommendation,
  deleteAccommodation,
  deleteRecommendation,
  updateAccommodation,
  updateRecommendation,
} from '@/app/actions/trips'
import {
  accommodationTypes,
  recommendationTypes,
} from '@/lib/trip-validation'

type Recommendation = {
  id: string
  title: string
  type: typeof recommendationTypes[number]
  description: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  imageUrl: string | null
  sortOrder: number
}

type Accommodation = {
  id: string
  name: string
  type: typeof accommodationTypes[number]
  description: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  website: string | null
  phone: string | null
  imageUrl: string | null
}

export function TripChildManager({
  tripId,
  recommendations,
  accommodations,
}: {
  tripId: string
  recommendations: Recommendation[]
  accommodations: Accommodation[]
}) {
  return (
    <div className="mt-8 grid gap-8">
      <section className="grid gap-4 rounded-2xl border border-[#dfe5e0] bg-white p-5">
        <div>
          <h2 className="text-xl font-semibold">Recommendations</h2>
          <p className="mt-1 text-sm text-[#718489]">{recommendations.length} of 30</p>
        </div>
        {recommendations.map((item) => <RecommendationForm key={item.id} tripId={tripId} initial={item} />)}
        {recommendations.length < 30
          ? <RecommendationForm tripId={tripId} />
          : <p className="text-sm text-[#718489]">The recommendation limit has been reached.</p>}
      </section>

      <section className="grid gap-4 rounded-2xl border border-[#dfe5e0] bg-white p-5">
        <div>
          <h2 className="text-xl font-semibold">Accommodations</h2>
          <p className="mt-1 text-sm text-[#718489]">{accommodations.length} of 15</p>
        </div>
        {accommodations.map((item) => <AccommodationForm key={item.id} tripId={tripId} initial={item} />)}
        {accommodations.length < 15
          ? <AccommodationForm tripId={tripId} />
          : <p className="text-sm text-[#718489]">The accommodation limit has been reached.</p>}
      </section>
    </div>
  )
}

function RecommendationForm({ tripId, initial }: { tripId: string; initial?: Recommendation }) {
  const router = useRouter()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [type, setType] = useState<typeof recommendationTypes[number]>(initial?.type ?? 'ATTRACTION')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [latitude, setLatitude] = useState(initial?.latitude == null ? '' : String(initial.latitude))
  const [longitude, setLongitude] = useState(initial?.longitude == null ? '' : String(initial.longitude))
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0))
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      setError('')
      const input = {
        title, type, description, address,
        latitude: latitude === '' ? null : latitude,
        longitude: longitude === '' ? null : longitude,
        imageUrl,
        sortOrder,
      }
      const result = initial
        ? await updateRecommendation(initial.id, input)
        : await addRecommendation(tripId, input)
      if ('error' in result) {
        setError(result.error ?? 'Could not save the recommendation.')
        return
      }
      router.refresh()
    })
  }

  function remove() {
    if (!initial || !window.confirm('Delete this recommendation?')) return
    startTransition(async () => {
      setError('')
      const result = await deleteRecommendation(initial.id)
      if ('error' in result) {
        setError(result.error ?? 'Could not delete the recommendation.')
        return
      }
      router.refresh()
    })
  }

  return (
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-[#edf0ed] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{initial ? `Edit ${initial.title}` : 'Add recommendation'}</h3>
        {initial && <button type="button" onClick={remove} disabled={pending} className="text-xs font-semibold text-[#a94f40]">Delete</button>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Title
          <input required minLength={2} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Type
          <select value={type} onChange={(event) => setType(event.target.value as typeof type)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal">
            {recommendationTypes.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ').toLowerCase()}</option>)}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-xs font-semibold">Description
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={2} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Address
          <input value={address} onChange={(event) => setAddress(event.target.value)} maxLength={240} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Image URL
          <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} maxLength={2000} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold">Latitude
          <input type="number" min={-90} max={90} step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Longitude
          <input type="number" min={-180} max={180} step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Sort order
          <input type="number" min={0} max={999} value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
      </div>
      {error && <p role="alert" className="text-xs text-[#a94f40]">{error}</p>}
      <button type="submit" disabled={pending} className="justify-self-start rounded-full bg-[#183f52] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
        {pending ? 'Saving...' : initial ? 'Save recommendation' : 'Add recommendation'}
      </button>
    </form>
  )
}

function AccommodationForm({ tripId, initial }: { tripId: string; initial?: Accommodation }) {
  const router = useRouter()
  const [name, setName] = useState(initial?.name ?? '')
  const [type, setType] = useState<typeof accommodationTypes[number]>(initial?.type ?? 'HOTEL')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [latitude, setLatitude] = useState(initial?.latitude == null ? '' : String(initial.latitude))
  const [longitude, setLongitude] = useState(initial?.longitude == null ? '' : String(initial.longitude))
  const [website, setWebsite] = useState(initial?.website ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      setError('')
      const input = {
        name, type, description, address,
        latitude: latitude === '' ? null : latitude,
        longitude: longitude === '' ? null : longitude,
        website, phone, imageUrl,
      }
      const result = initial
        ? await updateAccommodation(initial.id, input)
        : await addAccommodation(tripId, input)
      if ('error' in result) {
        setError(result.error ?? 'Could not save the accommodation.')
        return
      }
      router.refresh()
    })
  }

  function remove() {
    if (!initial || !window.confirm('Delete this accommodation?')) return
    startTransition(async () => {
      setError('')
      const result = await deleteAccommodation(initial.id)
      if ('error' in result) {
        setError(result.error ?? 'Could not delete the accommodation.')
        return
      }
      router.refresh()
    })
  }

  return (
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-[#edf0ed] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{initial ? `Edit ${initial.name}` : 'Add accommodation'}</h3>
        {initial && <button type="button" onClick={remove} disabled={pending} className="text-xs font-semibold text-[#a94f40]">Delete</button>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Name
          <input required minLength={2} maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Type
          <select value={type} onChange={(event) => setType(event.target.value as typeof type)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal">
            {accommodationTypes.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ').toLowerCase()}</option>)}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-xs font-semibold">Description
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={2} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Address
          <input value={address} onChange={(event) => setAddress(event.target.value)} maxLength={240} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Website
          <input type="url" value={website} onChange={(event) => setWebsite(event.target.value)} maxLength={2000} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Phone
          <input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={40} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Image URL
          <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} maxLength={2000} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Latitude
          <input type="number" min={-90} max={90} step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Longitude
          <input type="number" min={-180} max={180} step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} className="rounded-lg border border-[#dfe5e0] px-3 py-2 text-sm font-normal" />
        </label>
      </div>
      {error && <p role="alert" className="text-xs text-[#a94f40]">{error}</p>}
      <button type="submit" disabled={pending} className="justify-self-start rounded-full bg-[#183f52] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
        {pending ? 'Saving...' : initial ? 'Save accommodation' : 'Add accommodation'}
      </button>
    </form>
  )
}
