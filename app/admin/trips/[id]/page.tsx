import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getAdminTrip } from '@/app/actions/trips'
import { TripDeleteButton } from '@/components/trip-delete-button'
import { TripModerationButtons } from '@/components/trip-moderation-buttons'
import { requireAdmin } from '@/lib/auth-helpers'

export default async function AdminTripPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
  } catch {
    redirect('/login?callbackUrl=/admin/trips')
  }
  const { id } = await params
  const trip = await getAdminTrip(id)
  if (!trip) notFound()

  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[1050px]">
        <Link href="/admin/trips" className="text-sm font-semibold text-[#6b9a83]">← All trips</Link>
        <header className="mt-7 rounded-[24px] border border-[#dfe5e0] bg-white p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#d57561]">Admin preview · {trip.status}</p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-.05em]">{trip.title}</h1>
          <p className="mt-3 text-sm text-[#718489]">By {trip.guide.displayName} · {[trip.city?.name, trip.country?.name].filter(Boolean).join(', ') || 'No location'}</p>
          {trip.description && <p className="mt-5 whitespace-pre-wrap leading-7 text-[#718489]">{trip.description}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={`/dashboard/trips/${trip.id}/edit`} className="rounded-full border border-[#c8d4d1] px-4 py-2 text-sm font-semibold">Edit trip and children</Link>
            <TripDeleteButton id={trip.id} />
            <TripModerationButtons id={trip.id} status={trip.status} />
          </div>
        </header>

        <div className="mt-7 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-[#dfe5e0] bg-white p-5">
            <h2 className="text-xl font-semibold">Recommendations</h2>
            <div className="mt-4 grid gap-3">
              {trip.recommendations.map((item) => (
                <article key={item.id} className="rounded-xl border border-[#edf0ed] p-4">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold">{item.title}</h3>
                    <span className="text-xs text-[#718489]">{item.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6b9a83]">{item.type.replaceAll('_', ' ').toLowerCase()}</p>
                  {item.description && <p className="mt-2 text-sm text-[#718489]">{item.description}</p>}
                  {item.address && <p className="mt-2 text-sm text-[#718489]">{item.address}</p>}
                </article>
              ))}
              {!trip.recommendations.length && <p className="text-sm text-[#718489]">No recommendations.</p>}
            </div>
          </section>
          <section className="rounded-2xl border border-[#dfe5e0] bg-white p-5">
            <h2 className="text-xl font-semibold">Accommodations</h2>
            <div className="mt-4 grid gap-3">
              {trip.accommodations.map((item) => (
                <article key={item.id} className="rounded-xl border border-[#edf0ed] p-4">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold">{item.name}</h3>
                    <span className="text-xs text-[#718489]">{item.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6b9a83]">{item.type.replaceAll('_', ' ').toLowerCase()}</p>
                  {item.description && <p className="mt-2 text-sm text-[#718489]">{item.description}</p>}
                  {item.address && <p className="mt-2 text-sm text-[#718489]">{item.address}</p>}
                  {item.website && <a href={item.website} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-block text-sm text-[#d57561]">Website</a>}
                </article>
              ))}
              {!trip.accommodations.length && <p className="text-sm text-[#718489]">No accommodations.</p>}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

export const metadata = { title: 'Trip review · Tefilat Ha-Derech', robots: { index: false, follow: false } }
