export type TripRole = 'USER' | 'GUIDE' | 'ADMIN'
export type GuideStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE' | 'EXPIRED'
export type TripStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'INACTIVE'

export function canCreateTrip({
  role,
  guideStatus,
  userIsActive,
}: {
  role: TripRole
  guideStatus: GuideStatus | null
  userIsActive: boolean
}) {
  return role === 'GUIDE' && guideStatus === 'ACTIVE' && userIsActive
}

export function canManageTrip({
  currentUserId,
  currentRole,
  tripGuideUserId,
}: {
  currentUserId: string
  currentRole: TripRole
  tripGuideUserId: string
}) {
  return currentRole === 'ADMIN'
    || (currentRole === 'GUIDE' && currentUserId === tripGuideUserId)
}

export function isTripPubliclyVisible({
  tripStatus,
  guideStatus,
  userIsActive,
}: {
  tripStatus: TripStatus
  guideStatus: GuideStatus
  userIsActive: boolean
}) {
  return tripStatus === 'ACTIVE' && guideStatus === 'ACTIVE' && userIsActive
}

export function nextTripStatusAfterEdit({
  role,
  currentStatus,
}: {
  role: TripRole
  currentStatus: TripStatus
}): TripStatus {
  return role === 'ADMIN' ? currentStatus : 'PENDING'
}
