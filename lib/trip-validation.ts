import { z } from 'zod'

const optionalText = (max: number) => z.preprocess(
  (value) => value === '' || value == null ? null : value,
  z.string().trim().max(max).nullable(),
)

const optionalHttpUrl = z.preprocess(
  (value) => value === '' || value == null ? null : value,
  z.string().trim().url('Enter a valid URL.').max(2000).nullable(),
).refine(
  (value) => !value || /^https?:\/\//i.test(value),
  'Enter a valid HTTP or HTTPS URL.',
)

const optionalCoordinate = (min: number, max: number) => z.preprocess((value) => {
  if (value === '' || value == null) return null
  if (typeof value === 'number') return value
  const number = Number(value)
  return Number.isFinite(number) ? number : value
}, z.number().min(min).max(max).nullable())

const optionalCuid = z.preprocess(
  (value) => value === '' || value == null ? null : value,
  z.string().cuid().nullable(),
)

const coordinates = {
  latitude: optionalCoordinate(-90, 90),
  longitude: optionalCoordinate(-180, 180),
}

function validateCoordinates(
  { latitude, longitude }: { latitude: number | null; longitude: number | null },
  context: z.RefinementCtx,
) {
  if ((latitude === null) !== (longitude === null)) {
    context.addIssue({
      code: 'custom',
      message: 'Enter both latitude and longitude, or leave both empty.',
      path: [latitude === null ? 'latitude' : 'longitude'],
    })
  }
}

export const tripSchema = z.object({
  title: z.string().trim().min(3, 'Enter a trip title.').max(150),
  description: optionalText(3000),
  countryId: optionalCuid,
  cityId: optionalCuid,
  imageUrl: optionalHttpUrl,
}).superRefine(({ countryId, cityId }, context) => {
  if (cityId && !countryId) {
    context.addIssue({
      code: 'custom',
      message: 'Choose a country before choosing a city.',
      path: ['countryId'],
    })
  }
})

export const recommendationTypes = [
  'ATTRACTION',
  'RESTAURANT',
  'NATURE',
  'SHOPPING',
  'CHILDREN',
  'JEWISH',
  'OTHER',
] as const

export const accommodationTypes = ['HOTEL', 'HOSTEL', 'APARTMENT', 'GUESTHOUSE', 'OTHER'] as const

export const recommendationSchema = z.object({
  title: z.string().trim().min(2).max(150),
  type: z.enum(recommendationTypes),
  description: optionalText(1000),
  address: optionalText(240),
  imageUrl: optionalHttpUrl,
  sortOrder: z.coerce.number().int().min(0).max(999),
  ...coordinates,
}).superRefine(validateCoordinates)

export const accommodationSchema = z.object({
  name: z.string().trim().min(2).max(150),
  type: z.enum(accommodationTypes),
  description: optionalText(1000),
  address: optionalText(240),
  website: optionalHttpUrl,
  phone: optionalText(40),
  imageUrl: optionalHttpUrl,
  ...coordinates,
}).superRefine(validateCoordinates)

export const tripSearchSchema = z.object({
  search: z.string().trim().max(120).optional(),
  countryId: z.preprocess((value) => value === '' ? undefined : value, z.string().cuid().optional()),
  cityId: z.preprocess((value) => value === '' ? undefined : value, z.string().cuid().optional()),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  take: z.coerce.number().int().min(1).max(24).default(12),
})

export const tripIdSchema = z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/)
export const recommendationIdSchema = tripIdSchema
export const accommodationIdSchema = tripIdSchema
export const tripStatusSchema = z.enum(['ACTIVE', 'REJECTED', 'INACTIVE'])

export type TripInput = z.infer<typeof tripSchema>
export type RecommendationInput = z.infer<typeof recommendationSchema>
export type AccommodationInput = z.infer<typeof accommodationSchema>
