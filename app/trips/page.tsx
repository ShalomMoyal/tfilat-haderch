import Link from 'next/link'
import { getPublicTrips, getTripLocations } from '@/app/actions/trips'

type SearchParams = Record<string, string | string[] | undefined>
const first = (value: string | string[] | undefined) => typeof value === 'string' ? value : undefined

export default async function TripsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const search = first(params.search)
  const countryId = first(params.countryId)
  const cityId = first(params.cityId)
  const page = Math.max(1, Number(first(params.page)) || 1)
  const [result, locations] = await Promise.all([
    getPublicTrips({ search, countryId, cityId, page, take: 12 }),
    getTripLocations(),
  ])
  const nextParams = new URLSearchParams()
  if (search) nextParams.set('search', search)
  if (countryId) nextParams.set('countryId', countryId)
  if (cityId) nextParams.set('cityId', cityId)

  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[1200px]">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#d57561]">Go thoughtfully</p>
        <h1 className="mt-3 max-w-3xl text-5xl font-medium tracking-[-.05em]">Trips made by people who know the way.</h1>

        <form action="/trips" className="mt-8 grid gap-3 rounded-2xl border border-[#dfe5e0] bg-white p-4 md:grid-cols-[1fr_220px_220px_auto]">
          <input name="search" defaultValue={search ?? ''} maxLength={120} placeholder="Search trips" className="rounded-xl border border-[#dfe5e0] px-4 py-3 text-sm" />
          <select name="countryId" defaultValue={countryId ?? ''} className="rounded-xl border border-[#dfe5e0] px-4 py-3 text-sm">
            <option value="">All countries</option>
            {locations.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
          </select>
          <select name="cityId" defaultValue={cityId ?? ''} className="rounded-xl border border-[#dfe5e0] px-4 py-3 text-sm">
            <option value="">All cities</option>
            {locations.flatMap((country) => country.cities.map((city) => (
              <option key={city.id} value={city.id}>{city.name}, {country.name}</option>
            )))}
          </select>
          <button className="rounded-xl bg-[#183f52] px-5 py-3 text-sm font-semibold text-white">Search</button>
        </form>

        <p className="mt-6 text-sm text-[#718489]">{result.total} approved {result.total === 1 ? 'trip' : 'trips'}</p>
        {result.items.length ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((trip) => (
              <Link key={trip.id} href={`/trips/${trip.id}`} className="overflow-hidden rounded-[20px] border border-[#dfe5e0] bg-white transition hover:-translate-y-1 hover:shadow-lg">
                {trip.imageUrl ? <img src={trip.imageUrl} alt="" className="h-48 w-full object-cover" /> : <div className="h-48 bg-[#e0eee5]" />}
                <div className="p-5">
                  <p className="text-xs font-semibold text-[#6b9a83]">{[trip.city?.name, trip.country?.name].filter(Boolean).join(', ') || 'Destination guide'}</p>
                  <h2 className="mt-2 text-xl font-semibold">{trip.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#6b7d83]">{trip.description}</p>
                  <p className="mt-5 border-t border-[#edf0ed] pt-4 text-xs text-[#718489]">By {trip.guide.displayName}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-[#cad9d2] bg-white p-8 text-center text-sm text-[#718489]">No approved trips match these filters.</div>
        )}

        {result.total > page * 12 && (
          <div className="mt-8 text-center">
            <Link href={`/trips?${nextParams.toString()}&page=${page + 1}`} className="inline-flex rounded-full border border-[#b9c7c5] px-5 py-3 text-sm font-semibold">Next page</Link>
          </div>
        )}
      </div>
    </main>
  )
}

export const metadata = {
  title: 'Trips · Tefilat Ha-Derech',
  description: 'Browse approved community-curated Jewish travel trips.',
}
