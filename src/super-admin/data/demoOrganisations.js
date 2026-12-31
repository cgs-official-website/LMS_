// Deterministic demo dataset for the Organisation Monitoring Centre demo.
// Fictional organisations only — never persisted, never sent to the backend.

function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261229)
const pick = (list) => list[Math.floor(rand() * list.length)]
const int = (min, max) => min + Math.floor(rand() * (max - min + 1))

const FIRST_NAMES = ['Aarav', 'Diya', 'Arjun', 'Ananya', 'Rohan', 'Ishita', 'Kabir', 'Meera', 'Vihaan', 'Sara', 'Aditya', 'Kavya', 'Reyansh', 'Navya', 'Yash', 'Aisha', 'Dev', 'Ira', 'Krishna', 'Tara']
const LAST_NAMES = ['Sharma', 'Patel', 'Verma', 'Iyer', 'Reddy', 'Nair', 'Singh', 'Khan', 'Das', 'Mehta', 'Joshi', 'Rao', 'Pillai', 'Chopra', 'Bose']
const INSTITUTES = [
  'Greenfield', 'Silverline', 'Heritage', 'Rise', 'Apex', 'Brightpath', 'Crestview', 'Northgate',
  'Riverdale', 'Oakridge', 'Sunrise', 'Bluepeak', 'Clearwater', 'Stonebridge', 'Lotus Valley',
  'Skyline', 'Golden Gate', 'Everline', 'Maple Grove', 'Cedar Point', 'Palm Court', 'Willow Creek',
  'Harbor View', 'Summit Ridge', 'Unity', 'Vidya', 'Pragati', 'Jyoti', 'Vikas', 'Shiksha',
]
const SUFFIXES = ['Public School', 'International School', 'College', 'Institute of Technology', 'Business School', 'Academy', 'Senior Secondary School', 'Polytechnic', 'Law College', 'Medical College', 'University', 'Training Institute']
const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Pune', 'Hyderabad', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Lucknow', 'Indore', 'Surat', 'Nagpur']
const TYPES = ['SCHOOL', 'COLLEGE', 'UNIVERSITY', 'TRAINING_INSTITUTE', 'CORPORATE']

const PLANS = [
  { name: 'NEXORA Basic', maxSeats: 199, storageLimitGb: 25, price: 10000, period: 'YEAR', features: ['Core LMS', 'Course catalogue', 'Basic reports'] },
  { name: 'NEXORA Standard', maxSeats: 499, storageLimitGb: 50, price: 20000, period: 'YEAR', features: ['Core LMS', 'Course catalogue', 'Assessments', 'Enhanced reports'] },
  { name: 'NEXORA Professional', maxSeats: 1499, storageLimitGb: 100, price: 30000, period: 'YEAR', features: ['Core LMS', 'Assessments', 'Advanced analytics', 'Priority support'] },
  { name: 'NEXORA Premium', maxSeats: 39973, storageLimitGb: 125, price: null, period: 'YEAR', customQuote: true, features: ['Everything in Professional', 'Dedicated manager', 'Custom integrations'] },
]

const SUB_STATUSES = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'EXPIRED', 'PENDING', 'SUSPENDED', 'CANCELLED']
const ORG_STATUSES = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'PENDING', 'PENDING', 'PENDING', 'PENDING', 'PENDING', 'PENDING', 'PENDING', 'SUSPENDED', 'SUSPENDED', 'SUSPENDED', 'SUSPENDED', 'INACTIVE', 'INACTIVE', 'INACTIVE', 'INACTIVE']

const COURSE_TOPICS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science', 'Economics', 'History', 'Programming', 'Data Analytics', 'Marketing', 'Design']
const AUDIT_ACTIONS = ['ORG_UPDATED', 'USER_ROLE_CHANGED', 'SUBSCRIPTION_RENEWED', 'PAYMENT_RECORDED', 'MEMBER_ADDED', 'PANEL_UPDATED', 'SETTINGS_CHANGED', 'COURSE_APPROVED']
const TICKET_SUBJECTS = ['Login issue for staff', 'Course access request', 'Billing question', 'Assessment error', 'Content upload problem', 'Panel access request']

function makeAlerts(org) {
  const alerts = []
  const { status, subscription, capacity, activity } = org
  const payments = subscription?.payments || []
  const add = (severity, code, message, recommendation) => alerts.push({ severity, code, message, recommendation })

  if (status === 'PENDING' && org.ageDays > 14) add('warning', 'ORG_PENDING_REVIEW', `Organisation has been pending for ${org.ageDays} days without activation.`, 'Review the organisation application and subscription payment status.')
  if (status === 'SUSPENDED' || status === 'INACTIVE') add('critical', 'ORG_NOT_ACTIVE', `Organisation status is ${status}.`, 'Verify the reason and resolve outstanding issues before reactivation.')
  if (!subscription) {
    add('warning', 'NO_SUBSCRIPTION', 'No subscription record exists for this organisation.', 'Confirm whether a subscription should be created.')
  } else {
    if (subscription.status === 'EXPIRED' || subscription.expired) add('critical', 'SUBSCRIPTION_EXPIRED', `Subscription (${subscription.planName}) has expired.`, 'Contact the organisation about renewal.')
    else if (subscription.expiringSoon) add('warning', 'SUBSCRIPTION_EXPIRING', `Subscription (${subscription.planName}) expires in ${subscription.daysToExpiry} days.`, 'Reach out about renewal and confirm payment scheduling.')
    if (subscription.status === 'PENDING') add('warning', 'SUBSCRIPTION_PENDING', `Subscription (${subscription.planName}) is awaiting payment verification.`, 'Verify the subscription payment to activate.')
    if (subscription.status === 'SUSPENDED') add('critical', 'SUBSCRIPTION_SUSPENDED', `Subscription (${subscription.planName}) is suspended.`, 'Investigate the suspension reason.')
    if (capacity.allocated && capacity.students > capacity.allocated) add('critical', 'CAPACITY_EXCEEDED', `Student count (${capacity.students}) exceeds allocated capacity (${capacity.allocated}).`, 'Review capacity — an upgrade may be required.')
    else if (capacity.allocated && capacity.usageRatio >= 0.8) add('warning', 'CAPACITY_NEAR_LIMIT', `Student capacity is ${Math.round(capacity.usageRatio * 100)}% utilised.`, 'Plan for a capacity upgrade before the limit is reached.')
    if (capacity.storageAvailable && capacity.storageUsedGb / capacity.storageLimitGb >= 0.9) add('critical', 'STORAGE_HIGH', `Storage usage is above 90% of the plan allowance.`, 'Review storage needs or plan an upgrade.')
    else if (capacity.storageAvailable && capacity.storageUsedGb / capacity.storageLimitGb >= 0.75) add('warning', 'STORAGE_WARNING', 'Storage usage is approaching the plan allowance.', 'Monitor storage growth.')
  }
  const failed = payments.find((p) => p.status === 'FAILED')
  if (failed) add('warning', 'PAYMENT_FAILED', `Latest subscription payment of ₹${Number(failed.amount).toLocaleString('en-IN')} failed.`, 'Follow up to complete payment verification.')
  const pendingPay = payments.find((p) => p.status === 'PENDING' && org.ageDays > 3)
  if (pendingPay && !failed) add('information', 'PAYMENT_PENDING', 'A subscription payment has been pending for more than 3 days.', 'Check payment verification status.')
  if (activity.auditEventsLast30Days > 50) add('information', 'HIGH_AUDIT_ACTIVITY', `${activity.auditEventsLast30Days} audit events in the last 30 days.`, 'Review recent administrative activity.')
  return alerts
}

function healthOf(alerts) {
  if (alerts.some((a) => a.severity === 'critical')) return 'critical'
  if (alerts.some((a) => a.severity === 'warning')) return 'warning'
  if (alerts.some((a) => a.severity === 'information')) return 'information'
  return 'healthy'
}

function monthlyGrowth(total) {
  const buckets = []
  let remaining = total
  for (let i = 5; i >= 0; i -= 1) {
    const size = i === 0 ? remaining : Math.min(remaining, int(2, Math.max(3, Math.round(total / 8))))
    remaining -= size
    buckets.push(size)
  }
  const now = new Date()
  return buckets.map((members, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1)
    return { month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, members }
  })
}

export function buildDemoOrganisations() {
  const orgs = []
  const usedNames = new Set()

  for (let i = 0; i < 56; i += 1) {
    let name = ''
    do {
      name = `${pick(INSTITUTES)} ${pick(SUFFIXES)}`
      if (rand() < 0.3) name += ` ${pick(CITIES)}`
    } while (usedNames.has(name))
    usedNames.add(name)

    const status = ORG_STATUSES[i] || 'ACTIVE'
    const ageDays = int(10, 900)
    const createdAt = new Date(Date.now() - ageDays * 86400000).toISOString()
    const plan = pick(PLANS)
    const subStatus = status === 'PENDING' && rand() < 0.5 ? 'PENDING' : pick(SUB_STATUSES)
    const students = Math.min(plan.maxSeats + int(-20, 120), int(15, plan.maxSeats + 100))
    const teachers = Math.max(2, Math.round(students / int(12, 22)))
    const storageLimitGb = plan.storageLimitGb
    const storageUsedGb = Math.round(storageLimitGb * (rand() < 0.12 ? 0.92 + rand() * 0.2 : rand() * 0.85) * 10) / 10
    const allocated = subStatus === 'ACTIVE' || subStatus === 'EXPIRED' ? plan.maxSeats : null

    const daysToExpiry = subStatus === 'EXPIRED' ? -int(1, 60) : subStatus === 'ACTIVE' ? int(-5, 120) : null
    const endsAt = daysToExpiry === null ? null : new Date(Date.now() + daysToExpiry * 86400000).toISOString()
    const startsAt = endsAt ? new Date(new Date(endsAt).getTime() - 365 * 86400000).toISOString() : null

    const payments = []
    const paymentCount = int(1, 4)
    for (let p = 0; p < paymentCount; p += 1) {
      payments.push({
        id: `pay-${i}-${p}`,
        status: p === paymentCount - 1 && rand() < 0.18 ? 'PENDING' : rand() < 0.12 ? 'FAILED' : 'SUCCEEDED',
        amount: plan.price ?? int(80000, 250000),
        currency: 'INR',
        type: 'ORGANISATION_SUBSCRIPTION',
        createdAt: new Date(Date.now() - int(1, 300) * 86400000).toISOString(),
        invoiceReference: `INV/${2025 + (p % 2)}/${String(1000 + i * 7 + p)}`,
      })
    }

    const subscription = {
      hasSubscription: subStatus !== 'NONE',
      status: subStatus,
      planName: plan.name,
      planId: `plan-${plan.name}`,
      price: plan.price,
      customQuote: plan.customQuote,
      billingPeriod: plan.period,
      startsAt,
      endsAt,
      daysToExpiry,
      expired: subStatus === 'EXPIRED' || (daysToExpiry !== null && daysToExpiry < 0),
      expiringSoon: daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= 30,
      seatsAllocated: allocated ?? plan.maxSeats,
      planMaxSeats: plan.maxSeats,
      storageLimitGb,
      pendingPlanName: rand() < 0.08 ? pick(PLANS).name : null,
      payments,
      history: [
        { id: `h-${i}-1`, status: subStatus, note: 'Subscription recorded', createdAt, changedBy: 'NEXORA Super Admin' },
        ...(rand() < 0.08 ? [{ id: `h-${i}-2`, status: 'RENEWED', note: 'Subscription renewed for 12 months', createdAt: new Date(Date.now() - int(60, 300) * 86400000).toISOString(), changedBy: 'NEXORA Super Admin' }] : []),
      ],
    }

    const adminCount = int(1, 2)
    const admins = Array.from({ length: adminCount }, (_, a) => ({
      id: `admin-${i}-${a}`,
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      email: `admin${i}${a}@${name.toLowerCase().replace(/[^a-z]+/g, '')}.edu`,
      isActive: rand() > 0.05,
    }))

    const courseCount = int(0, 8)
    const courses = Array.from({ length: courseCount }, (_, c) => ({
      id: `course-${i}-${c}`,
      title: `${pick(COURSE_TOPICS)} ${pick(['Foundation', 'Advanced', 'Crash Course', 'Certificate Program', 'Workshop'])}`,
      status: pick(['PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'APPROVED', 'DRAFT', 'ARCHIVED']),
      category: pick(COURSE_TOPICS),
      createdAt: new Date(Date.now() - int(5, 500) * 86400000).toISOString(),
      purchases: int(0, 120),
      contents: int(2, 15),
      assessments: int(0, 4),
    }))

    const auditEventsLast30Days = int(0, 90)
    const auditEvents = Array.from({ length: Math.min(auditEventsLast30Days, 25) }, (_, a) => ({
      id: `audit-${i}-${a}`,
      action: pick(AUDIT_ACTIONS),
      resourceType: pick(['Organisation', 'User', 'Subscription', 'Payment', 'Course']),
      resourceId: `res-${i}-${a}`,
      actor: admins[0]?.name || 'System',
      targetUser: rand() < 0.4 ? `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}` : null,
      createdAt: new Date(Date.now() - int(0, 30) * 86400000).toISOString(),
    }))

    const tickets = Array.from({ length: int(0, 4) }, (_, t) => ({
      id: `ticket-${i}-${t}`,
      ticketNumber: `TKT-${2026}${String(i * 10 + t).padStart(4, '0')}`,
      subject: pick(TICKET_SUBJECTS),
      status: pick(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
      priority: pick(['LOW', 'MEDIUM', 'HIGH']),
      createdAt: new Date(Date.now() - int(0, 60) * 86400000).toISOString(),
    }))

    const attemptsTotal = int(0, 400)
    const attempts = Array.from({ length: Math.min(attemptsTotal, 12) }, (_, a) => ({
      assessment: `${pick(COURSE_TOPICS)} Quiz ${a + 1}`,
      status: pick(['GRADED', 'GRADED', 'GRADED', 'SUBMITTED', 'IN_PROGRESS']),
      score: rand() < 0.7 ? Math.round(rand() * 40 + 55) : null,
      submittedAt: new Date(Date.now() - int(0, 45) * 86400000).toISOString(),
    }))

    const org = {
      id: `demo-org-${i}`,
      name,
      type: pick(TYPES),
      email: `contact@${name.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 24)}.edu`,
      phone: `+91 98${int(10000000, 99999999)}`,
      registrationNumber: `${pick(['UGC', 'AICTE', 'ISO', 'NAAC'])}/${int(2015, 2025)}/${String(int(10000, 99999))}`,
      address: `${int(1, 500)}, ${pick(['MG Road', 'Station Road', 'Lake View', 'College Street', 'Ring Road'])}, ${pick(CITIES)}`,
      status,
      enabledPanels: ['student', 'learner', 'teacher', 'instructor', 'organisation_admin'],
      createdAt,
      updatedAt: new Date(Date.now() - int(0, 30) * 86400000).toISOString(),
      ageDays,
      admins,
      subscription,
      users: {
        total: students + teachers + adminCount,
        active: Math.round((students + teachers + adminCount) * 0.94),
        byRole: { ORGANISATION_ADMIN: adminCount, TEACHER: teachers, STUDENT: students },
        byStatus: { ACTIVE: Math.round((students + teachers) * 0.9), INACTIVE: Math.round((students + teachers) * 0.08), SUSPENDED: Math.round((students + teachers) * 0.02) },
        joinedLast30Days: int(0, Math.max(1, Math.round(students * 0.15))),
        monthlyGrowth: monthlyGrowth(students + teachers + adminCount),
        members: [
          ...admins.map((a) => ({ ...a, roles: ['ORGANISATION_ADMIN'], status: 'ACTIVE', joinedAt: createdAt })),
          ...Array.from({ length: Math.min(teachers + students, 12) }, (_, m) => ({
            id: `member-${i}-${m}`,
            name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
            email: `member${m}@demo.edu`,
            isActive: rand() > 0.06,
            status: pick(['ACTIVE', 'ACTIVE', 'ACTIVE', 'INACTIVE']),
            roles: [pick(['STUDENT', 'TEACHER'])],
            joinedAt: new Date(Date.now() - int(1, 300) * 86400000).toISOString(),
          })),
        ],
      },
      capacity: {
        students,
        teachers,
        allocated: subscription.seatsAllocated ?? plan.maxSeats,
        usageRatio: allocated ? students / allocated : null,
        remaining: allocated ? Math.max(0, allocated - students) : null,
        storageLimitGb,
        storageUsedGb,
        storageRatio: storageLimitGb ? storageUsedGb / storageLimitGb : null,
        storageAvailable: storageLimitGb != null,
        storageNote: storageLimitGb != null
          ? `Demo storage reading: ${storageUsedGb} GB of ${storageLimitGb} GB plan allowance (simulated metering).`
          : 'Storage limit not tracked for this plan — confirm with the organisation.',
      },
      learning: {
        courses,
        coursePurchases: { total: courses.reduce((s, c) => s + c.purchases, 0), succeeded: Math.round(courses.reduce((s, c) => s + c.purchases, 0) * 0.85), revenue: Math.round(courses.reduce((s, c) => s + c.purchases, 0) * 4500), pending: int(0, 8) },
        assessments: {
          total: attemptsTotal,
          submitted: Math.round(attemptsTotal * 0.8),
          graded: Math.round(attemptsTotal * 0.72),
          avgScore: int(55, 88),
          recent: attempts,
        },
      },
      activity: {
        auditEventsLast30Days,
        auditEvents,
        openSupportTickets: tickets.filter((t) => ['OPEN', 'IN_PROGRESS', 'REOPENED'].includes(t.status)).length,
        supportTickets: tickets,
        applications: status === 'PENDING' ? [{ id: `app-${i}`, status: 'PENDING', createdAt, reviewedAt: null }] : [],
      },
    }

    org.alerts = makeAlerts(org)
    org.health = healthOf(org.alerts)
    orgs.push(org)
  }

  return orgs
}

export const DEMO_ORGANISATIONS = buildDemoOrganisations()
export default DEMO_ORGANISATIONS
