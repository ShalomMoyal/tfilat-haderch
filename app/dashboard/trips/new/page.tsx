import Link from 'next/link'
import { redirect } from 'next/navigation'
import { TripForm } from '@/components/trip-form'
import { requireAuth } from '@/lib/auth-helpers'
import { canCreateTrip } from '@/lib/trip-access'
import { prisma } from '@/lib/prisma'
import { getTripLocations } from '@/app/actions/trips'

export default async function NewTripPage() {
  let session: Awaited<ReturnType<typeof requireAuth>>
  try {
    session = await requireAuth()
  } catch {
    redirect('/guide')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      isActive: true,
      guideProfile: { select: { status: true } },
    },
  })
  if (!user || !canCreateTrip({
    role: user.role,
    guideStatus: user.guideProfile?.status ?? null,
    userIsActive: user.isActive,
  })) {
    redirect('/guide')
  }

  const locations = await getTripLocations()
  return (
    <main className="min-h-screen bg-[#f7f7f2] px-5 py-10 text-[#183f52] md:px-10 md:py-16">
      <div className="mx-auto max-w-[760px]">
        <Link href="/dashboard/trips" className="text-sm font-semibold text-[#6b9a83]">← My trips</Link>
        <div className="mt-8 rounded-[24px] border border-[#dfe5e0] bg-white p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#d57561]">New trip</p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-.05em]">Share a thoughtful itinerary</h1>
          <p className="mt-3 text-sm leading-6 text-[#718489]">New trips are submitted for administrator approval.</p>
          <div className="mt-7"><TripForm locations={locations} /></div>
        </div>
      </div>
    </main>
  )
}

export const metadata = { title: 'Create trip · Tefilat Ha-Derech', robots: { index: false, follow: false } }
