const STORAGE_KEY = 'nexora_super_admin_notifications_preview'

export const NOTIFICATION_CATEGORIES = [
  'Subscription',
  'Payment',
  'Organisation',
  'Course',
  'Platform Announcement',
]

const SUPPORT_CONVERSATION_PATTERN = /\b(?:support(?:\s+(?:ticket|query|request|case))?|technical(?:\s+(?:support|issue|problem))?|bug(?:\s+report|\s+issue)?|application\s+(?:bug|error|issue)|development\s+(?:problem|issue))\b/i

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'incoming-renewal',
    direction: 'received',
    category: 'Subscription',
    title: 'Subscription renewal options',
    message: 'Please share the available renewal options for our organisation plan.',
    organisation: 'Vertex Academy',
    senderName: 'Meera Shah',
    senderRole: 'Organisation Admin',
    createdAt: '2026-12-18T15:18:00+05:30',
    read: false,
    replies: [
      {
        id: 'incoming-renewal-reply-1',
        senderName: 'Super Admin',
        senderRole: 'Super Admin',
        message: 'I will send the renewal choices and updated pricing shortly.',
        createdAt: '2026-12-18T16:02:00+05:30',
        direction: 'sent',
      },
    ],
  },
  {
    id: 'incoming-expiry',
    direction: 'received',
    category: 'Subscription',
    title: 'Subscription expiry reminder',
    message: 'The annual organisation subscription for Bright School is due to expire in 14 days.',
    organisation: 'Bright School',
    senderName: 'NEXORA Billing',
    senderRole: 'Platform Notification',
    createdAt: '2026-12-18T11:05:00+05:30',
    read: false,
    replies: [],
  },
  {
    id: 'incoming-payment',
    direction: 'received',
    category: 'Payment',
    title: 'Organisation payment confirmed',
    message: 'Payment for the annual learning package has been confirmed. Reference: NX-ORG-4821.',
    organisation: 'Northstar College',
    senderName: 'NEXORA Payments',
    senderRole: 'Platform Notification',
    createdAt: '2026-12-17T09:30:00+05:30',
    read: true,
    replies: [],
  },
  {
    id: 'incoming-organisation',
    direction: 'received',
    category: 'Organisation',
    title: 'Organisation account update',
    message: 'Our admin contact details have changed. Please advise how we can update the account.',
    organisation: 'Bright School',
    senderName: 'Rohan Patel',
    senderRole: 'Organisation Admin',
    createdAt: '2026-12-16T11:05:00+05:30',
    read: true,
    replies: [],
  },
  {
    id: 'incoming-course',
    direction: 'received',
    category: 'Course',
    title: 'New course announcement',
    message: 'Our learners are beginning the new data literacy course next week. Please update the organisation course catalogue.',
    organisation: 'Northstar College',
    senderName: 'Alicia Ward',
    senderRole: 'Organisation Admin',
    createdAt: '2026-12-15T10:42:00+05:30',
    read: true,
    replies: [],
  },
  {
    id: 'sent-platform-announcement',
    direction: 'sent',
    category: 'Platform Announcement',
    title: 'Year-end learning calendar update',
    message: 'The updated year-end learning calendar is now available for organisation administrators.',
    recipient: 'All organisations',
    recipientRole: 'Organisation Admin',
    organisation: 'All organisations',
    senderName: 'Super Admin',
    senderRole: 'Super Admin',
    createdAt: '2026-12-14T12:00:00+05:30',
    read: true,
    replies: [],
  },
]

function inferCategory(notification) {
  const text = `${notification.category || ''} ${notification.title || ''} ${notification.message || ''}`.toLowerCase()
  if (/renew|expir|subscription/.test(text)) return 'Subscription'
  if (/payment|invoice|billing|receipt/.test(text)) return 'Payment'
  if (/course/.test(text)) return 'Course'
  if (/announcement|platform/.test(text)) return 'Platform Announcement'
  return 'Organisation'
}

function normalizeNotification(notification) {
  const direction = notification.direction === 'sent' ? 'sent' : 'received'
  const organisation = notification.organisation || notification.recipient || 'NEXORA'
  const replies = Array.isArray(notification.replies)
    ? notification.replies.filter((reply) => reply
      && typeof reply.id === 'string'
      && typeof reply.senderName === 'string'
      && typeof reply.senderRole === 'string'
      && typeof reply.message === 'string'
      && typeof reply.createdAt === 'string')
    : []

  return {
    ...notification,
    direction,
    category: NOTIFICATION_CATEGORIES.includes(notification.category) ? notification.category : inferCategory(notification),
    organisation,
    recipient: notification.recipient || organisation,
    senderName: notification.senderName || (direction === 'sent' ? 'Super Admin' : `${organisation} Admin`),
    senderRole: notification.senderRole || (direction === 'sent' ? 'Super Admin' : 'Organisation Admin'),
    read: Boolean(notification.read),
    unreadReply: Boolean(notification.unreadReply),
    replies,
  }
}

function isBusinessNotification(notification) {
  const category = String(notification?.category || '')
  return notification
    && typeof notification.id === 'string'
    && typeof notification.title === 'string'
    && !notification.isSupportTicket
    && !/(?:support|technical|bug)/i.test(category)
    && !SUPPORT_CONVERSATION_PATTERN.test(`${notification.title} ${notification.message || ''}`)
}

export function loadNotifications() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return INITIAL_NOTIFICATIONS

  try {
    const notifications = JSON.parse(saved)
    if (Array.isArray(notifications) && notifications.every((item) =>
      item && typeof item.id === 'string' && typeof item.title === 'string'
    )) {
      return notifications.filter(isBusinessNotification).map(normalizeNotification)
    }
    console.error('Saved Super Admin preview notifications have an invalid format.')
  } catch (error) {
    console.error('Unable to read saved Super Admin preview notifications.', error)
  }

  return INITIAL_NOTIFICATIONS
}

export function saveNotifications(notifications) {
  try {
    const businessNotifications = notifications.filter(isBusinessNotification).map(normalizeNotification)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(businessNotifications))
  } catch (error) {
    console.error('Unable to save Super Admin preview notifications.', error)
  }
}
