export const SUBSCRIPTION_TIERS = [
  { key: 'BASIC', label: 'Basic', min: 0, max: 199, range: 'Below 200 students (max 199)' },
  { key: 'STANDARD', label: 'Standard', min: 200, max: 499, range: '200-499 students' },
  { key: 'PROFESSIONAL', label: 'Professional', min: 500, max: 1499, range: '500-1,499 students' },
  { key: 'PREMIUM', label: 'Premium', min: 1500, max: Infinity, range: '1,500+ students' },
]

export function getStudentTier(studentCount) {
  if (!Number.isInteger(studentCount) || studentCount < 0) return null
  return SUBSCRIPTION_TIERS.find((tier) => studentCount >= tier.min && studentCount <= tier.max) || null
}

export function getCapacityTier(maxSeats) {
  if (!Number.isInteger(maxSeats) || maxSeats < 1) return null
  return SUBSCRIPTION_TIERS.find((tier) => maxSeats >= Math.max(1, tier.min) && maxSeats <= tier.max) || null
}

