import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTripForEdit, getTripLocations } from '@/app/actions/trips'
import { TripChildManager } from '@/components/trip-child-manager'
import { TripForm } from '@/components/trip-form'
import { requireAuth } from '@/lib/auth-helpers'

export default async function EditTripPage({ params }: { params: Promise<{ id: string }> }) {
  let session: Awaited<ReturnType<typeof requireAuth>>
  try {
    session = await requireAuth()
  } catch {
    redirect('/guide')
  }
  if (session.user.role !== 'GUIDE' && session.user.role !== 'ADMIN') redirect('/guide')

  const { id } = await params
  const [trip, locations] = await Promise.all([getTripForEdit(id), getTripLocations()])
  if (!trip) redirect('/dashboard/trips')

  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[900px]">
        <Link href="/dashboard/trips" className="text-sm font-semibold text-[#6b9a83]">← My trips</Link>
        <div className="mt-8 rounded-[24px] border border-[#dfe5e0] bg-white p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#d57561]">Edit trip</p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-.05em]">{trip.title}</h1>
          <p className="mt-2 text-sm text-[#718489]">Status: {trip.status}</p>
          <div className="mt-7">
            <TripForm
              locations={locations}
              initial={{
                id: trip.id,
                title: trip.title,
                description: trip.description,
                countryId: trip.countryId,
                cityId: trip.cityId,
                imageUrl: trip.imageUrl,
                status: trip.status,
              }}
              isAdmin={session.user.role === 'ADMIN'}
            />
          </div>
        </div>
        <TripChildManager
          tripId={trip.id}
          recommendations={trip.recommendations}
          accommodations={trip.accommodations}
        />
      </div>
    </main>
  )
}

export const metadata = { title: 'Edit trip · Tefilat Ha-Derech', robots: { index: false, follow: false } }
