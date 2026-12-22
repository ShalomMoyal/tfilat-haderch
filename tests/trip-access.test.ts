import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canCreateTrip,
  canManageTrip,
  isTripPubliclyVisible,
  nextTripStatusAfterEdit,
} from '../lib/trip-access.ts'
import {
  accommodationSchema,
  recommendationSchema,
  tripSchema,
} from '../lib/trip-validation.ts'

test('only active guide profiles on active guide accounts can create trips', () => {
  assert.equal(canCreateTrip({ role: 'GUIDE', guideStatus: 'ACTIVE', userIsActive: true }), true)
  assert.equal(canCreateTrip({ role: 'GUIDE', guideStatus: 'PENDING', userIsActive: true }), false)
  assert.equal(canCreateTrip({ role: 'GUIDE', guideStatus: 'INACTIVE', userIsActive: true }), false)
  assert.equal(canCreateTrip({ role: 'GUIDE', guideStatus: 'ACTIVE', userIsActive: false }), false)
  assert.equal(canCreateTrip({ role: 'ADMIN', guideStatus: null, userIsActive: true }), false)
})

test('trip management is limited to the owning guide or an admin', () => {
  assert.equal(canManageTrip({ currentUserId: 'guide-1', currentRole: 'GUIDE', tripGuideUserId: 'guide-1' }), true)
  assert.equal(canManageTrip({ currentUserId: 'guide-2', currentRole: 'GUIDE', tripGuideUserId: 'guide-1' }), false)
  assert.equal(canManageTrip({ currentUserId: 'admin-1', currentRole: 'ADMIN', tripGuideUserId: 'guide-1' }), true)
  assert.equal(canManageTrip({ currentUserId: 'guide-1', currentRole: 'USER', tripGuideUserId: 'guide-1' }), false)
})

test('public visibility requires an active trip, guide profile, and user account', () => {
  assert.equal(isTripPubliclyVisible({ tripStatus: 'ACTIVE', guideStatus: 'ACTIVE', userIsActive: true }), true)
  assert.equal(isTripPubliclyVisible({ tripStatus: 'PENDING', guideStatus: 'ACTIVE', userIsActive: true }), false)
  assert.equal(isTripPubliclyVisible({ tripStatus: 'ACTIVE', guideStatus: 'INACTIVE', userIsActive: true }), false)
  assert.equal(isTripPubliclyVisible({ tripStatus: 'ACTIVE', guideStatus: 'ACTIVE', userIsActive: false }), false)
})

test('guide edits return trips to pending while admin edits preserve status', () => {
  assert.equal(nextTripStatusAfterEdit({ role: 'GUIDE', currentStatus: 'ACTIVE' }), 'PENDING')
  assert.equal(nextTripStatusAfterEdit({ role: 'GUIDE', currentStatus: 'REJECTED' }), 'PENDING')
  assert.equal(nextTripStatusAfterEdit({ role: 'ADMIN', currentStatus: 'ACTIVE' }), 'ACTIVE')
})

test('trip schema allows optional location but requires country for a city', () => {
  const validTrip = { title: 'A trip', description: '', countryId: '', cityId: '', imageUrl: '' }
  assert.equal(tripSchema.safeParse(validTrip).success, true)
  assert.equal(tripSchema.safeParse({ ...validTrip, cityId: 'clxxxxxxxxxxxxxxxxxxxxxxxx' }).success, false)
})

test('child schemas require paired in-range coordinates and HTTP URLs', () => {
  const recommendation = {
    title: 'Museum',
    type: 'ATTRACTION',
    description: '',
    address: '',
    latitude: '40.7',
    longitude: '-73.9',
    imageUrl: '',
    sortOrder: '0',
  }
  assert.equal(recommendationSchema.safeParse(recommendation).success, true)
  assert.equal(recommendationSchema.safeParse({ ...recommendation, longitude: '' }).success, false)
  assert.equal(recommendationSchema.safeParse({ ...recommendation, latitude: '91' }).success, false)
  assert.equal(recommendationSchema.safeParse({ ...recommendation, imageUrl: 'javascript:alert(1)' }).success, false)

  const accommodation = {
    name: 'Hotel',
    type: 'HOTEL',
    description: '',
    address: '',
    latitude: '',
    longitude: '',
    website: 'https://example.com',
    phone: '',
    imageUrl: '',
  }
  assert.equal(accommodationSchema.safeParse(accommodation).success, true)
  assert.equal(accommodationSchema.safeParse({ ...accommodation, phone: 'x'.repeat(41) }).success, false)
})
