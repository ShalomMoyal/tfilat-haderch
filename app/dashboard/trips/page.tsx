import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getMyTrips } from '@/app/actions/trips'
import { TripDeleteButton } from '@/components/trip-delete-button'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

const statusClass = {
  PENDING: 'bg-[#f6edcf] text-[#8b6e25]',
  ACTIVE: 'bg-[#e0eee5] text-[#467568]',
  REJECTED: 'bg-[#f6e2dc] text-[#a94f40]',
  INACTIVE: 'bg-[#e0ebef] text-[#356579]',
} as const

export default async function MyTripsPage() {
  let session: Awaited<ReturnType<typeof requireAuth>>
  try {
    session = await requireAuth()
  } catch {
    redirect('/guide')
  }
  if (session.user.role !== 'GUIDE' && session.user.role !== 'ADMIN') redirect('/guide')

  const profile = await prisma.guideProfile.findUnique({
    where: { userId: session.user.id },
    select: { status: true, user: { select: { isActive: true } } },
  })
  if (session.user.role !== 'ADMIN' && (!profile || profile.status !== 'ACTIVE' || !profile.user.isActive)) redirect('/guide')

  const trips = await getMyTrips()
  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[1050px]">
        <Link href="/dashboard" className="text-sm font-semibold text-[#6b9a83]">← Dashboard</Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#d57561]">Guide workspace</p>
            <h1 className="mt-2 text-4xl font-medium tracking-[-.05em]">My trips</h1>
          </div>
          <Link href="/dashboard/trips/new" className="rounded-full bg-[#183f52] px-5 py-3 text-sm font-semibold text-white">Create a trip</Link>
        </div>
        <section className="mt-7 grid gap-3">
          {trips.map((trip) => (
            <article key={trip.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dfe5e0] bg-white p-5">
              <Link href={`/dashboard/trips/${trip.id}/edit`} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{trip.title}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass[trip.status]}`}>{trip.status}</span>
                </div>
                <p className="mt-2 text-sm text-[#718489]">{[trip.city?.name, trip.country?.name].filter(Boolean).join(', ') || 'No location selected'}</p>
              </Link>
              <TripDeleteButton id={trip.id} />
            </article>
          ))}
          {!trips.length && <p className="rounded-2xl border border-dashed border-[#cad9d2] bg-white p-8 text-center text-sm text-[#718489]">No trips yet. Create one to share your local recommendations.</p>}
        </section>
      </div>
    </main>
  )
}

export const metadata = { title: 'My trips · Tefilat Ha-Derech', robots: { index: false, follow: false } }
