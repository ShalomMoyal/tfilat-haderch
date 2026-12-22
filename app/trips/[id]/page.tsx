import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicTripById } from '@/app/actions/trips'
import { recommendationTypes } from '@/lib/trip-validation'

export default async function TripDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const trip = await getPublicTripById(id)
  if (!trip) notFound()

  const groups = recommendationTypes
    .map((type) => ({
      type,
      items: trip.recommendations.filter((recommendation) => recommendation.type === type),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[1050px]">
        <Link href="/trips" className="text-sm font-semibold text-[#6b9a83]">← Back to trips</Link>
        <header className="mt-8 overflow-hidden rounded-[24px] border border-[#dfe5e0] bg-white">
          {trip.imageUrl && <img src={trip.imageUrl} alt="" className="h-[320px] w-full object-cover" />}
          <div className="p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#6b9a83]">{[trip.city?.name, trip.country?.name].filter(Boolean).join(', ')}</p>
            <h1 className="mt-3 text-4xl font-medium tracking-[-.05em] md:text-5xl">{trip.title}</h1>
            {trip.description && <p className="mt-5 max-w-3xl whitespace-pre-wrap text-base leading-7 text-[#718489]">{trip.description}</p>}
            <p className="mt-5 text-sm text-[#718489]">
              Guided by <Link href={`/guides/${trip.guide.id}`} className="font-semibold text-[#183f52] underline">{trip.guide.displayName}</Link>
            </p>
          </div>
        </header>

        <div className="mt-8 grid gap-6">
          <section className="rounded-[20px] border border-[#dfe5e0] bg-white p-6">
            <h2 className="text-xl font-semibold">Recommendations</h2>
            {groups.length ? (
              <div className="mt-5 grid gap-6">
                {groups.map((group) => (
                  <section key={group.type}>
                    <h3 className="font-semibold">{group.type.replaceAll('_', ' ').toLowerCase()}</h3>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {group.items.map((recommendation) => (
                        <article key={recommendation.id} className="rounded-xl border border-[#edf0ed] p-4">
                          {recommendation.imageUrl && <img src={recommendation.imageUrl} alt="" className="mb-3 h-40 w-full rounded-lg object-cover" />}
                          <h4 className="font-semibold">{recommendation.title}</h4>
                          {recommendation.description && <p className="mt-2 text-sm leading-6 text-[#718489]">{recommendation.description}</p>}
                          {recommendation.address && <p className="mt-2 text-sm text-[#718489]">{recommendation.address}</p>}
                          {recommendation.latitude !== null && recommendation.longitude !== null && (
                            <a
                              href={`https://www.google.com/maps?q=${recommendation.latitude},${recommendation.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="mt-3 inline-block text-sm font-semibold text-[#d57561]"
                            >
                              Open map
                            </a>
                          )}
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : <p className="mt-4 text-sm text-[#718489]">No recommendations have been added.</p>}
          </section>

          <section className="rounded-[20px] border border-[#dfe5e0] bg-white p-6">
            <h2 className="text-xl font-semibold">Accommodations</h2>
            {trip.accommodations.length ? (
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {trip.accommodations.map((item) => (
                  <article key={item.id} className="rounded-xl border border-[#edf0ed] p-4">
                    {item.imageUrl && <img src={item.imageUrl} alt="" className="mb-3 h-40 w-full rounded-lg object-cover" />}
                    <p className="text-xs font-semibold uppercase text-[#6b9a83]">{item.type.replaceAll('_', ' ').toLowerCase()}</p>
                    <h3 className="mt-1 font-semibold">{item.name}</h3>
                    {item.description && <p className="mt-2 text-sm leading-6 text-[#718489]">{item.description}</p>}
                    {item.address && <p className="mt-2 text-sm text-[#718489]">{item.address}</p>}
                    {item.phone && <p className="mt-2 text-sm text-[#718489]">{item.phone}</p>}
                    {item.website && (
                      <a href={item.website} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block text-sm font-semibold text-[#d57561]">
                        Visit website
                      </a>
                    )}
                    {item.latitude !== null && item.longitude !== null && (
                      <a
                        href={`https://www.google.com/maps?q=${item.latitude},${item.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-3 ml-4 inline-block text-sm font-semibold text-[#d57561]"
                      >
                        Open map
                      </a>
                    )}
                  </article>
                ))}
              </div>
            ) : <p className="mt-4 text-sm text-[#718489]">No accommodations have been added.</p>}
          </section>
        </div>
      </div>
    </main>
  )
}
