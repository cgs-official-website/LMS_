const PLAN_STORAGE_KEY = 'nexora_super_admin_subscription_plans_preview'
const SUBSCRIPTION_STORAGE_KEY = 'nexora_super_admin_subscriptions_preview'
const ORGANISATION_ACCESS_STORAGE_KEY = 'nexora_super_admin_organisation_access_preview'

export const PANEL_OPTIONS = [
  { key: 'student', label: 'Student Panel', role: 'STUDENT' },
  { key: 'learner', label: 'Learner Panel', role: 'LEARNER' },
  { key: 'teacher', label: 'Teacher Panel', role: 'TEACHER' },
  { key: 'instructor', label: 'Instructor / Trainer Panel', role: 'INSTRUCTOR' },
  { key: 'organisation_admin', label: 'Organisation Admin Panel', role: 'ORGANISATION_ADMIN' },
]

export const INITIAL_PLANS = [
  {
    id: 1, name: 'Basic Learner', audience: 'Individual', price: '₹499', period: 'month', tier: 'Basic',
    limits: '5 courses · 2 assessments', ai: 'Not included',
    features: ['Core courses', 'Basic assessments', 'Progress tracking'],
    panels: ['learner'], status: 'Active', popular: false,
  },
  {
    id: 2, name: 'Premium Learner', audience: 'Individual', price: '₹1,499', period: 'month', tier: 'Premium',
    limits: 'Unlimited courses · 20 assessments', ai: 'AI mentor included',
    features: ['All courses', 'AI mentor', 'Certificates', 'Priority support'],
    panels: ['learner'], status: 'Active', popular: true,
  },
  {
    id: 3, name: 'College Essential', audience: 'Institution', price: '₹18,999', period: 'year', tier: 'Essential',
    limits: '500 student / learner seats · 3 included courses', maxSeats: 500, courseIds: ['course-1', 'course-4', 'course-7'], ai: 'Not included',
    features: ['Organisation course package', 'Learner reports', 'Bulk enrolment'],
    panels: ['student', 'learner', 'teacher', 'instructor'], status: 'Active', popular: false,
  },
  {
    id: 4, name: 'Enterprise AI', audience: 'Institution', price: 'Custom', period: 'year', tier: 'Enterprise',
    limits: 'Unlimited student / learner seats · 6 included courses', maxSeats: null,
    courseIds: ['course-1', 'course-2', 'course-4', 'course-5', 'course-7', 'course-8'],
    ai: 'Full AI suite included',
    features: ['Organisation course package', 'SSO', 'Advanced analytics', 'Dedicated support'],
    panels: ['student', 'learner', 'teacher', 'instructor'], status: 'Active', popular: false,
  },
]

export const INITIAL_SUBSCRIPTIONS = [
  {
    id: 'preview-sub-1', ownerType: 'Organisation', owner: 'Northstar College', planId: 3,
    startDate: '2026-01-01', expiryDate: '2027-01-01', status: 'Active', paymentStatus: 'Paid',
    history: [{ date: '2026-01-01', event: 'College Essential assigned', status: 'Paid' }],
  },
  {
    id: 'preview-sub-2', ownerType: 'Organisation', owner: 'Vertex Academy', planId: 4,
    startDate: '2026-04-15', expiryDate: '2027-04-15', status: 'Active', paymentStatus: 'Pending',
    history: [{ date: '2026-04-15', event: 'Enterprise AI assigned', status: 'Pending' }],
  },
  {
    id: 'preview-sub-3', ownerType: 'Individual Learner', owner: 'Aditya Rao', planId: 2,
    startDate: '2026-10-01', expiryDate: '2027-10-01', status: 'Active', paymentStatus: 'Paid',
    history: [{ date: '2026-10-01', event: 'Premium Learner renewed', status: 'Paid' }],
  },
  {
    id: 'preview-sub-4', ownerType: 'Individual Learner', owner: 'Priya Sen', planId: 1,
    startDate: '2026-06-01', expiryDate: '2026-12-01', status: 'Expired', paymentStatus: 'Paid',
    history: [
      { date: '2026-06-01', event: 'Basic Learner assigned', status: 'Paid' },
      { date: '2026-12-01', event: 'Subscription expired', status: 'Paid' },
    ],
  },
]

function readStoredValue(key, fallback, validator) {
  const raw = localStorage.getItem(key)
  if (!raw) return fallback
  try {
    const value = JSON.parse(raw)
    if (validator(value)) return value
    console.error(`Saved ${key} preview data has an invalid format.`)
  } catch (error) {
    console.error(`Unable to read ${key} preview data.`, error)
  }
  return fallback
}

function saveStoredValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Unable to save ${key} preview data.`, error)
  }
}

export function loadSubscriptionPlans() {
  const plans = readStoredValue(
    PLAN_STORAGE_KEY,
    INITIAL_PLANS,
    (value) => Array.isArray(value) && value.every((plan) => plan && typeof plan === 'object'),
  )
  return plans.map((plan) => {
    const defaultPlan = INITIAL_PLANS.find((item) => item.id === plan.id)
    return {
      ...plan,
      panels: Array.isArray(plan.panels) ? plan.panels : defaultPlan?.panels || [],
    }
  })
}
export const saveSubscriptionPlans = (plans) => saveStoredValue(PLAN_STORAGE_KEY, plans)
export const loadPreviewSubscriptions = () => readStoredValue(SUBSCRIPTION_STORAGE_KEY, INITIAL_SUBSCRIPTIONS, Array.isArray)
export const savePreviewSubscriptions = (subscriptions) => saveStoredValue(SUBSCRIPTION_STORAGE_KEY, subscriptions)
export const loadOrganisationAccess = () => readStoredValue(ORGANISATION_ACCESS_STORAGE_KEY, {}, (value) => value && typeof value === 'object' && !Array.isArray(value))
export const saveOrganisationAccess = (access) => saveStoredValue(ORGANISATION_ACCESS_STORAGE_KEY, access)

export function getPlanExpiryDate(startDate, period) {
  if (!startDate) return ''
  const [year, month, day] = startDate.split('-').map(Number)
  const expiry = new Date(Date.UTC(year, month - 1, 1))
  const months = { month: 1, quarter: 3, year: 12 }[period] || 12
  expiry.setUTCMonth(expiry.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth() + 1, 0)).getUTCDate()
  expiry.setUTCDate(Math.min(day, lastDay))
  return expiry.toISOString().slice(0, 10)
}

// Panel availability is independent of subscription plans: every organisation
// can be configured with any applicable panel. The Organisation Admin panel is
// always enabled (enforced again by the backend).
export function panelsSuggestedForOrganisation() {
  return PANEL_OPTIONS.map((panel) => panel.key)
}
