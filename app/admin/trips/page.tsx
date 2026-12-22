import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminTrips } from '@/app/actions/trips'
import { requireAdmin } from '@/lib/auth-helpers'

const statusClass = {
  PENDING: 'bg-[#f6edcf] text-[#8b6e25]',
  ACTIVE: 'bg-[#e0eee5] text-[#467568]',
  REJECTED: 'bg-[#f6e2dc] text-[#a94f40]',
  INACTIVE: 'bg-[#e0ebef] text-[#356579]',
} as const

type SearchParams = Record<string, string | string[] | undefined>
const first = (value: string | string[] | undefined) => typeof value === 'string' ? value : undefined

export default async function AdminTripsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  try {
    await requireAdmin()
  } catch {
    redirect('/login?callbackUrl=/admin/trips')
  }

  const params = await searchParams
  const search = first(params.search)
  const countryId = first(params.countryId)
  const cityId = first(params.cityId)
  const page = Math.max(1, Number(first(params.page)) || 1)
  const result = await getAdminTrips({ search, countryId, cityId, page, take: 24 })
  const nextParams = new URLSearchParams()
  if (search) nextParams.set('search', search)
  if (countryId) nextParams.set('countryId', countryId)
  if (cityId) nextParams.set('cityId', cityId)

  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[1100px]">
        <Link href="/admin" className="text-sm font-semibold text-[#6b9a83]">← Admin dashboard</Link>
        <h1 className="mt-7 text-4xl font-medium tracking-[-.05em]">All trips</h1>
        <form action="/admin/trips" className="mt-6 grid gap-3 rounded-2xl border border-[#dfe5e0] bg-white p-4 md:grid-cols-[1fr_auto]">
          <input name="search" defaultValue={search ?? ''} maxLength={120} placeholder="Search trips" className="rounded-xl border border-[#dfe5e0] px-4 py-3 text-sm" />
          <button className="rounded-xl bg-[#183f52] px-5 py-3 text-sm font-semibold text-white">Search</button>
        </form>
        <p className="mt-5 text-sm text-[#718489]">{result.total} trips</p>
        <div className="mt-4 grid gap-3">
          {result.items.map((trip) => (
            <Link key={trip.id} href={`/admin/trips/${trip.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfe5e0] bg-white p-5 hover:border-[#a9c3b7]">
              <div>
                <h2 className="font-semibold">{trip.title}</h2>
                <p className="mt-1 text-sm text-[#718489]">By {trip.guide.displayName} · {[trip.city?.name, trip.country?.name].filter(Boolean).join(', ') || 'No location'}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass[trip.status]}`}>{trip.status}</span>
            </Link>
          ))}
          {!result.items.length && <p className="rounded-2xl border border-dashed border-[#cad9d2] bg-white p-8 text-center text-sm text-[#718489]">No trips found.</p>}
        </div>
        {result.total > page * 24 && (
          <div className="mt-8 text-center">
            <Link href={`/admin/trips?${nextParams.toString()}&page=${page + 1}`} className="rounded-full border border-[#b9c7c5] px-5 py-3 text-sm font-semibold">Next page</Link>
          </div>
        )}
      </div>
    </main>
  )
}

export const metadata = { title: 'All trips · Tefilat Ha-Derech', robots: { index: false, follow: false } }
