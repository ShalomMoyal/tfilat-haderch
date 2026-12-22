'use server'

import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { requireAdmin, requireAuth } from '@/lib/auth-helpers'
import { canCreateTrip, canManageTrip, nextTripStatusAfterEdit } from '@/lib/trip-access'
import {
  accommodationIdSchema,
  accommodationSchema,
  recommendationIdSchema,
  recommendationSchema,
  tripIdSchema,
  tripSchema,
  tripSearchSchema,
  tripStatusSchema,
} from '@/lib/trip-validation'
import { prisma } from '@/lib/prisma'

type Session = Awaited<ReturnType<typeof requireAuth>>
type TripClient = Prisma.TransactionClient | typeof prisma
type TripAccess = {
  id: string
  guideId: string
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE'
  guide: { userId: string }
}

async function sessionOrNull(): Promise<Session | null> {
  try {
    return await requireAuth()
  } catch {
    return null
  }
}

function canManage(user: Session['user'], tripGuideUserId: string) {
  return canManageTrip({
    currentUserId: user.id,
    currentRole: user.role ?? 'USER',
    tripGuideUserId,
  })
}

async function findTripAccess(client: TripClient, tripId: string): Promise<TripAccess | null> {
  return client.trip.findUnique({
    where: { id: tripId },
    select: { id: true, guideId: true, status: true, guide: { select: { userId: true } } },
  })
}

async function findRecommendationAccess(client: TripClient, id: string) {
  return client.tripRecommendation.findUnique({
    where: { id },
    select: {
      id: true,
      trip: {
        select: { id: true, guideId: true, guide: { select: { userId: true } } },
      },
    },
  })
}

async function findAccommodationAccess(client: TripClient, id: string) {
  return client.accommodation.findUnique({
    where: { id },
    select: {
      id: true,
      trip: {
        select: { id: true, guideId: true, guide: { select: { userId: true } } },
      },
    },
  })
}

async function findActiveGuide(client: TripClient, userId: string) {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      isActive: true,
      guideProfile: { select: { id: true, status: true } },
    },
  })
  if (!user || !canCreateTrip({
    role: user.role,
    guideStatus: user.guideProfile?.status ?? null,
    userIsActive: user.isActive,
  })) return null
  return user.guideProfile
}

async function validateLocation(client: TripClient, countryId: string | null, cityId: string | null) {
  if (countryId) {
    const country = await client.country.findUnique({ where: { id: countryId }, select: { id: true } })
    if (!country) return 'Choose a valid country.'
  }
  if (cityId) {
    if (!countryId) return 'Choose a country before choosing a city.'
    const city = await client.city.findUnique({ where: { id: cityId }, select: { countryId: true } })
    if (!city || city.countryId !== countryId) return 'Choose a city within the selected country.'
  }
  return null
}

function revalidateTripPaths(tripId: string, guideId: string) {
  revalidatePath('/trips')
  revalidatePath(`/trips/${tripId}`)
  revalidatePath('/guides')
  revalidatePath(`/guides/${guideId}`)
  revalidatePath('/dashboard')
  revalidatePath('/admin')
}

export async function getPublicTrips(input: unknown = {}) {
  const parsed = tripSearchSchema.safeParse(input)
  if (!parsed.success) return { items: [], total: 0 }
  const { search, countryId, cityId, page, take } = parsed.data
  const where: Prisma.TripWhereInput = {
    status: 'ACTIVE',
    guide: { status: 'ACTIVE', user: { isActive: true } },
    ...(countryId ? { countryId } : {}),
    ...(cityId ? { cityId } : {}),
    ...(search ? {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        country: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
        guide: { select: { id: true, displayName: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * take,
      take,
    }),
    prisma.trip.count({ where }),
  ])
  return { items, total }
}

export async function getPublicTripById(id: unknown) {
  const parsedId = tripIdSchema.safeParse(id)
  if (!parsedId.success) return null

  return prisma.trip.findFirst({
    where: {
      id: parsedId.data,
      status: 'ACTIVE',
      guide: { status: 'ACTIVE', user: { isActive: true } },
    },
    select: {
      id: true,
      title: true,
      description: true,
      imageUrl: true,
      country: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      guide: { select: { id: true, displayName: true } },
      recommendations: {
        where: { status: 'ACTIVE' },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          imageUrl: true,
          sortOrder: true,
        },
      },
      accommodations: {
        where: { status: 'ACTIVE' },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          website: true,
          phone: true,
          imageUrl: true,
        },
      },
    },
  })
}

export async function getMyTrips() {
  const session = await requireAuth()
  const profile = await prisma.guideProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  })
  if (!profile) return []

  return prisma.trip.findMany({
    where: { guideId: profile.id },
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      country: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
    },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  })
}

export async function getTripForEdit(id: unknown) {
  const parsedId = tripIdSchema.safeParse(id)
  if (!parsedId.success) return null
  const session = await sessionOrNull()
  if (!session) return null

  const trip = await prisma.trip.findUnique({
    where: { id: parsedId.data },
    select: {
      id: true,
      guideId: true,
      title: true,
      description: true,
      countryId: true,
      cityId: true,
      imageUrl: true,
      status: true,
      country: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      guide: { select: { userId: true } },
      recommendations: {
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          imageUrl: true,
          sortOrder: true,
          status: true,
        },
      },
      accommodations: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          website: true,
          phone: true,
          imageUrl: true,
          status: true,
        },
      },
    },
  })
  if (!trip || !canManage(session.user, trip.guide.userId)) return null
  const { guide: _guide, ...editableTrip } = trip
  return editableTrip
}

export async function getAdminTrip(id: unknown) {
  const parsedId = tripIdSchema.safeParse(id)
  if (!parsedId.success) return null
  try {
    await requireAdmin()
  } catch {
    return null
  }

  return prisma.trip.findUnique({
    where: { id: parsedId.data },
    select: {
      id: true,
      title: true,
      description: true,
      countryId: true,
      cityId: true,
      imageUrl: true,
      status: true,
      country: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      guide: { select: { id: true, displayName: true } },
      recommendations: {
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          imageUrl: true,
          sortOrder: true,
          status: true,
        },
      },
      accommodations: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          type: true,
          description: true,
          address: true,
          latitude: true,
          longitude: true,
          website: true,
          phone: true,
          imageUrl: true,
          status: true,
        },
      },
    },
  })
}

export async function getAdminTrips(input: unknown = {}) {
  try {
    await requireAdmin()
  } catch {
    return { items: [], total: 0 }
  }

  const parsed = tripSearchSchema.safeParse(input)
  if (!parsed.success) return { items: [], total: 0 }
  const { search, countryId, cityId, page, take } = parsed.data
  const where: Prisma.TripWhereInput = {
    ...(countryId ? { countryId } : {}),
    ...(cityId ? { cityId } : {}),
    ...(search ? {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    } : {}),
  }
  const [items, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        country: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
        guide: { select: { displayName: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * take,
      take,
    }),
    prisma.trip.count({ where }),
  ])
  return { items, total }
}

export async function getTripLocations() {
  return prisma.country.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      cities: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
    },
  })
}

export async function createTrip(input: unknown) {
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before submitting a trip.' }
  const parsed = tripSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the trip details.' }

  const locationError = await validateLocation(prisma, parsed.data.countryId, parsed.data.cityId)
  if (locationError) return { error: locationError }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const profile = await findActiveGuide(tx, session.user.id)
      if (!profile) return { error: 'Only active guides can submit trips.' }
      const tripCount = await tx.trip.count({ where: { guideId: profile.id } })
      if (tripCount >= 50) return { error: 'A guide can create up to 50 trips.' }

      const trip = await tx.trip.create({
        data: {
          ...parsed.data,
          guideId: profile.id,
          status: 'PENDING',
        },
        select: { id: true, guideId: true },
      })
      return { success: true as const, ...trip }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })

    if ('error' in result) return result
    revalidateTripPaths(result.id, result.guideId)
    return { success: true, id: result.id }
  } catch {
    return { error: 'Could not submit the trip right now. Please try again.' }
  }
}

export async function updateTrip(id: unknown, input: unknown) {
  const parsedId = tripIdSchema.safeParse(id)
  if (!parsedId.success) return { error: 'This trip could not be found.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }
  const parsed = tripSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the trip details.' }

  const locationError = await validateLocation(prisma, parsed.data.countryId, parsed.data.cityId)
  if (locationError) return { error: locationError }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const trip = await findTripAccess(tx, parsedId.data)
      if (!trip) return { error: 'This trip could not be found.' }
      if (!canManage(session.user, trip.guide.userId)) {
        return { error: 'You do not have permission to edit this trip.' }
      }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }

      await tx.trip.update({
        where: { id: trip.id },
        data: {
          ...parsed.data,
          status: nextTripStatusAfterEdit({ role: session.user.role ?? 'USER', currentStatus: trip.status }),
        },
        select: { id: true },
      })
      return { success: true as const, id: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.id, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not update the trip. Please try again.' }
  }
}

export async function deleteTrip(id: unknown) {
  const parsedId = tripIdSchema.safeParse(id)
  if (!parsedId.success) return { error: 'This trip could not be found.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before deleting a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const trip = await findTripAccess(tx, parsedId.data)
      if (!trip) return { error: 'This trip could not be found.' }
      if (!canManage(session.user, trip.guide.userId)) {
        return { error: 'You do not have permission to delete this trip.' }
      }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can delete trips.' }
      }

      await tx.trip.delete({ where: { id: trip.id }, select: { id: true } })
      return { success: true as const, id: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.id, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not delete the trip. Please try again.' }
  }
}

export async function setTripStatus(id: unknown, status: unknown) {
  try {
    await requireAdmin()
  } catch {
    return { error: 'Only admins can change trip status.' }
  }
  const parsedId = tripIdSchema.safeParse(id)
  const parsedStatus = tripStatusSchema.safeParse(status)
  if (!parsedId.success || !parsedStatus.success) return { error: 'Invalid trip moderation request.' }

  try {
    const trip = await prisma.trip.update({
      where: { id: parsedId.data },
      data: { status: parsedStatus.data },
      select: { id: true, guideId: true },
    })
    revalidateTripPaths(trip.id, trip.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not update the trip status.' }
  }
}

export async function addRecommendation(tripId: unknown, input: unknown) {
  const parsedTripId = tripIdSchema.safeParse(tripId)
  const parsed = recommendationSchema.safeParse(input)
  if (!parsedTripId.success) return { error: 'This trip could not be found.' }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the recommendation details.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const trip = await findTripAccess(tx, parsedTripId.data)
      if (!trip) return { error: 'This trip could not be found.' }
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      const count = await tx.tripRecommendation.count({ where: { tripId: trip.id } })
      if (count >= 30) return { error: 'A trip can have up to 30 recommendations.' }

      const recommendation = await tx.tripRecommendation.create({
        data: { ...parsed.data, tripId: trip.id, status: 'ACTIVE' },
        select: { id: true },
      })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, id: recommendation.id, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true, id: result.id }
  } catch {
    return { error: 'Could not add the recommendation. Please try again.' }
  }
}

export async function updateRecommendation(id: unknown, input: unknown) {
  const parsedId = recommendationIdSchema.safeParse(id)
  const parsed = recommendationSchema.safeParse(input)
  if (!parsedId.success) return { error: 'This recommendation could not be found.' }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the recommendation details.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const recommendation = await findRecommendationAccess(tx, parsedId.data)
      if (!recommendation) return { error: 'This recommendation could not be found.' }
      const trip = recommendation.trip
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      await tx.tripRecommendation.update({
        where: { id: recommendation.id },
        data: { ...parsed.data, status: 'ACTIVE' },
      })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not update the recommendation. Please try again.' }
  }
}

export async function deleteRecommendation(id: unknown) {
  const parsedId = recommendationIdSchema.safeParse(id)
  if (!parsedId.success) return { error: 'This recommendation could not be found.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const recommendation = await findRecommendationAccess(tx, parsedId.data)
      if (!recommendation) return { error: 'This recommendation could not be found.' }
      const trip = recommendation.trip
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      await tx.tripRecommendation.delete({ where: { id: recommendation.id } })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not delete the recommendation. Please try again.' }
  }
}

export async function addAccommodation(tripId: unknown, input: unknown) {
  const parsedTripId = tripIdSchema.safeParse(tripId)
  const parsed = accommodationSchema.safeParse(input)
  if (!parsedTripId.success) return { error: 'This trip could not be found.' }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the accommodation details.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const trip = await findTripAccess(tx, parsedTripId.data)
      if (!trip) return { error: 'This trip could not be found.' }
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      const count = await tx.accommodation.count({ where: { tripId: trip.id } })
      if (count >= 15) return { error: 'A trip can have up to 15 accommodations.' }

      const accommodation = await tx.accommodation.create({
        data: {
          ...parsed.data,
          tripId: trip.id,
          createdById: session.user.id,
          status: 'ACTIVE',
        },
        select: { id: true },
      })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, id: accommodation.id, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true, id: result.id }
  } catch {
    return { error: 'Could not add the accommodation. Please try again.' }
  }
}

export async function updateAccommodation(id: unknown, input: unknown) {
  const parsedId = accommodationIdSchema.safeParse(id)
  const parsed = accommodationSchema.safeParse(input)
  if (!parsedId.success) return { error: 'This accommodation could not be found.' }
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the accommodation details.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const accommodation = await findAccommodationAccess(tx, parsedId.data)
      if (!accommodation) return { error: 'This accommodation could not be found.' }
      const trip = accommodation.trip
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      await tx.accommodation.update({
        where: { id: accommodation.id },
        data: { ...parsed.data, status: 'ACTIVE' },
      })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not update the accommodation. Please try again.' }
  }
}

export async function deleteAccommodation(id: unknown) {
  const parsedId = accommodationIdSchema.safeParse(id)
  if (!parsedId.success) return { error: 'This accommodation could not be found.' }
  const session = await sessionOrNull()
  if (!session) return { error: 'Sign in before editing a trip.' }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const accommodation = await findAccommodationAccess(tx, parsedId.data)
      if (!accommodation) return { error: 'This accommodation could not be found.' }
      const trip = accommodation.trip
      if (!canManage(session.user, trip.guide.userId)) return { error: 'You do not have permission to edit this trip.' }
      if (session.user.role !== 'ADMIN' && !(await findActiveGuide(tx, session.user.id))) {
        return { error: 'Only active guides can edit trips.' }
      }
      await tx.accommodation.delete({ where: { id: accommodation.id } })
      if (session.user.role !== 'ADMIN') {
        await tx.trip.update({ where: { id: trip.id }, data: { status: 'PENDING' }, select: { id: true } })
      }
      return { success: true as const, tripId: trip.id, guideId: trip.guideId }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if ('error' in result) return result
    revalidateTripPaths(result.tripId, result.guideId)
    return { success: true }
  } catch {
    return { error: 'Could not delete the accommodation. Please try again.' }
  }
}
