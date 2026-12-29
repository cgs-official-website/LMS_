import SubscriptionPlansPage from './SubscriptionPlansPage.jsx'
import AnalyticsPageView from './AnalyticsPage.jsx'
import SupportPageView from './SupportPage.jsx'
import SettingsPageView from './SettingsPage.jsx'
import ContentPageView from './ContentPage.jsx'
import CourseManagementPageView from './CourseManagementPage.jsx'
import SubscriptionsManagementPage from './SubscriptionsPage.jsx'
import EmailTemplateGallery from './EmailTemplateGallery.jsx'
import PaymentsPageView from './PaymentsPage.jsx'
import AssessmentsPageView from './AssessmentsPage.jsx'

const field = (name, label, type = 'text', options = [], required = false, full = false) =>
  ({ name, label, type, options, required, full })

const baseFields = {
  name: field('name', 'Name', 'text', [], true),
  title: field('title', 'Title', 'text', [], true),
  status: field('status', 'Status', 'select', ['Active', 'Pending', 'Inactive', 'Draft', 'Published', 'Open', 'Resolved', 'Cancelled'], true),
  category: field('category', 'Category', 'select', ['General'], true),
}

function makeConfig(overrides) {
  return {
    eyebrow: 'PLATFORM MANAGEMENT',
    addLabel: '+ Add Record',
    tableTitle: 'Records',
    searchPlaceholder: 'Search records...',
    tabs: ['All'],
    statuses: ['Active', 'Pending', 'Inactive', 'Draft', 'Published', 'Open', 'Resolved', 'Cancelled'],
    columns: [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [baseFields.name, baseFields.status],
    stats: [
      { label: 'Total Records', value: 'Preview', note: 'Frontend preview data' },
      { label: 'Active', value: 'Preview', note: 'Frontend preview data' },
    ],
    rows: [],
    ...overrides,
  }
}

export const moduleConfigs = {
  plans: makeConfig({
    title: 'Subscription Plans',
    description: 'Configure institution and individual pricing, features and billing cycles.',
    addLabel: '+ Create Plan',
    tableTitle: 'All Subscription Plans',
    searchPlaceholder: 'Search plans...',
    tabs: ['All', 'Institution', 'Individual'],
    statuses: ['Active', 'Draft', 'Inactive'],
    columns: [
      { key: 'name', label: 'Plan', sortable: true },
      { key: 'audience', label: 'Audience', sortable: true },
      { key: 'cycle', label: 'Billing', sortable: true },
      { key: 'price', label: 'Price', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('name', 'Plan Name', 'text', [], true),
      field('audience', 'Audience', 'select', ['Institution', 'Individual'], true),
      field('tier', 'Tier', 'select', ['Basic', 'Essential', 'Premium', 'Professional', 'Enterprise'], true),
      field('price', 'Price', 'text', [], true),
      field('cycle', 'Billing Cycle', 'select', ['Monthly', 'Quarterly', 'Annual'], true),
      field('features', 'Plan Features', 'textarea', [], true, true),
      field('status', 'Plan Status', 'select', ['Active', 'Draft', 'Inactive'], true),
    ],
    stats: [
      { label: 'Active Plans', value: '8', note: 'Frontend preview data' },
      { label: 'Institution Plans', value: '4', note: 'School to Enterprise' },
      { label: 'Individual Plans', value: '4', note: 'Basic to Premium' },
      { label: 'Most Popular', value: 'Premium', note: 'Frontend preview data' },
    ],
    rows: [
      { id: 1, name: 'College Essential', audience: 'Institution', tier: 'Essential', price: '₹18,999/year', cycle: 'Annual', status: 'Active', features: 'LMS, reporting, 500 learners' },
      { id: 2, name: 'Corporate Professional', audience: 'Institution', tier: 'Professional', price: '₹49,999/year', cycle: 'Annual', status: 'Active', features: 'AI insights, analytics, 2,000 learners' },
      { id: 3, name: 'Enterprise AI', audience: 'Institution', tier: 'Enterprise', price: 'Custom', cycle: 'Annual', status: 'Active', features: 'AI tutor, SSO, custom reporting' },
      { id: 4, name: 'Premium Learner', audience: 'Individual', tier: 'Premium', price: '₹1,499/month', cycle: 'Monthly', status: 'Active', features: 'All courses, AI mentor, certificates' },
      { id: 5, name: 'Basic Learner', audience: 'Individual', tier: 'Basic', price: '₹499/month', cycle: 'Monthly', status: 'Draft', features: 'Core courses and assessments' },
    ],
  }),
}

export function CoursesPage() { return <CourseManagementPageView /> }

Object.assign(moduleConfigs, {
  payments: makeConfig({
    title: 'Payment Management',
    description: 'Review transactions, payment states and refund requests.',
    addLabel: '+ Record Payment',
    tableTitle: 'Payment Transactions',
    searchPlaceholder: 'Search transaction or customer...',
    tabs: ['All', 'Successful', 'Pending', 'Failed', 'Refunded'],
    statuses: ['Successful', 'Pending', 'Failed', 'Refunded'],
    columns: [
      { key: 'transaction', label: 'Transaction ID', sortable: true },
      { key: 'customer', label: 'Customer', sortable: true },
      { key: 'method', label: 'Method', sortable: true },
      { key: 'amount', label: 'Amount', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('transaction', 'Transaction ID', 'text', [], true),
      field('customer', 'Customer', 'text', [], true),
      field('method', 'Payment Method', 'select', ['UPI', 'Card', 'Net Banking', 'Invoice'], true),
      field('amount', 'Amount', 'text', [], true),
      field('date', 'Payment Date', 'date', [], true),
      field('status', 'Status', 'select', ['Successful', 'Pending', 'Failed', 'Refunded'], true),
    ],
    stats: [
      { label: 'Collected Revenue', value: '₹18.4L', note: 'Frontend preview data' },
      { label: 'Successful', value: '1,842', note: '97.2% success rate' },
      { label: 'Pending', value: '₹84.2K', note: '12 transactions' },
      { label: 'Refunded', value: '₹26.8K', note: '5 transactions' },
    ],
    rows: [
      { id: 1, transaction: 'NX-260145', customer: 'Aditya Rao', method: 'UPI', amount: '₹1,499', date: '17 Dec 2026', status: 'Successful' },
      { id: 2, transaction: 'NX-260144', customer: 'Northstar College', method: 'Invoice', amount: '₹18,999', date: '17 Dec 2026', status: 'Pending' },
      { id: 3, transaction: 'NX-260143', customer: 'Priya Sen', method: 'Card', amount: '₹499', date: '16 Dec 2026', status: 'Successful' },
      { id: 4, transaction: 'NX-260142', customer: 'Meera Jain', method: 'Net Banking', amount: '₹8,999', date: '15 Dec 2026', status: 'Failed' },
    ],
  }),
  assessments: makeConfig({
    title: 'Assessment Management',
    description: 'View and monitor assessments, questions and grading information.',
    hideCreate: true,
    readOnly: true,
    tableTitle: 'All Assessments',
    searchPlaceholder: 'Search assessments...',
    tabs: ['All', 'Published', 'Draft', 'Closed'],
    statuses: ['Published', 'Draft', 'Closed'],
    columns: [
      { key: 'title', label: 'Assessment', sortable: true },
      { key: 'type', label: 'Type', sortable: true },
      { key: 'duration', label: 'Duration', sortable: true },
      { key: 'passing', label: 'Passing', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('title', 'Assessment Title', 'text', [], true),
      field('type', 'Assessment Type', 'select', ['MCQ', 'Practical', 'Assignment'], true),
      field('course', 'Assigned Course', 'text', [], true),
      field('duration', 'Duration', 'text', [], true),
      field('passing', 'Passing Marks', 'text', [], true),
      field('questions', 'Question Count', 'number', [], true),
      field('instructions', 'Instructions', 'textarea', [], true, true),
      field('status', 'Status', 'select', ['Published', 'Draft', 'Closed'], true),
    ],
    stats: [
      { label: 'Assessments', value: '126', note: 'Frontend preview data' },
      { label: 'Published', value: '94', note: 'Frontend preview data' },
      { label: 'Submissions', value: '8.6K', note: 'This month' },
      { label: 'Avg. Score', value: '72%', note: 'Frontend preview data' },
    ],
    rows: [
      { id: 1, title: 'JavaScript Fundamentals', type: 'MCQ', duration: '45 min', passing: '60%', questions: 30, status: 'Published' },
      { id: 2, title: 'Portfolio Case Study', type: 'Assignment', duration: '7 days', passing: '70%', questions: 5, status: 'Draft' },
      { id: 3, title: 'SQL Query Practical', type: 'Practical', duration: '90 min', passing: '65%', questions: 12, status: 'Closed' },
    ],
  }),
  support: makeConfig({
    title: 'Support Management',
    description: 'Resolve learner and organisation support requests.',
    addLabel: '+ Create Ticket',
    tableTitle: 'Support Tickets',
    searchPlaceholder: 'Search tickets or users...',
    tabs: ['All', 'Open', 'Pending', 'Resolved'],
    statuses: ['Open', 'Pending', 'Resolved'],
    columns: [
      { key: 'ticket', label: 'Ticket', sortable: true },
      { key: 'requester', label: 'Requester', sortable: true },
      { key: 'category', label: 'Category', sortable: true },
      { key: 'priority', label: 'Priority', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('ticket', 'Ticket ID', 'text', [], true),
      field('requester', 'User', 'text', [], true),
      field('category', 'Category', 'select', ['Account', 'Payment', 'Course', 'Technical', 'Other'], true),
      field('priority', 'Priority', 'select', ['Low', 'Medium', 'High', 'Urgent'], true),
      field('assignee', 'Assigned Staff', 'text', [], false),
      field('message', 'Description', 'textarea', [], true, true),
      field('status', 'Status', 'select', ['Open', 'Pending', 'Resolved'], true),
    ],
    stats: [
      { label: 'Open Tickets', value: '38', note: 'Frontend preview data' },
      { label: 'High Priority', value: '9', note: 'Needs attention' },
      { label: 'Resolved Today', value: '24', note: 'Frontend preview data' },
      { label: 'Avg. Response', value: '42 min', note: 'Frontend preview data' },
    ],
    rows: [
      { id: 1, ticket: '#NX-1048', requester: 'Aditya Rao', category: 'Payment', priority: 'High', assignee: 'Anita', status: 'Open' },
      { id: 2, ticket: '#NX-1047', requester: 'Northstar College', category: 'Account', priority: 'Medium', assignee: 'Kabir', status: 'Pending' },
      { id: 3, ticket: '#NX-1046', requester: 'Meera Jain', category: 'Course', priority: 'Low', assignee: 'Anita', status: 'Resolved' },
    ],
  }),
  analytics: makeConfig({
    title: 'Reports & Analytics',
    description: 'Explore platform growth, learner performance and revenue trends.',
    addLabel: '+ Create Report',
    tableTitle: 'Saved Reports',
    searchPlaceholder: 'Search reports...',
    tabs: ['All', 'User', 'Organisation', 'Course', 'Revenue'],
    statuses: ['Published', 'Draft'],
    analytics: [
      { label: 'GROWTH', title: 'User Analytics', labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], values: [42, 49, 58, 64, 76, 88] },
      { label: 'PERFORMANCE', title: 'Course Completion', labels: ['React', 'Design', 'Python', 'AI', 'Business'], values: [82, 74, 69, 61, 78] },
      { label: 'REVENUE', title: 'Revenue Analytics', labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], values: [38, 47, 53, 66, 72, 84] },
      { label: 'LEARNING', title: 'Assessment Performance', labels: ['A', 'B', 'C', 'D', 'E'], values: [88, 76, 71, 64, 79] },
    ],
    columns: [
      { key: 'title', label: 'Report', sortable: true },
      { key: 'category', label: 'Category', sortable: true },
      { key: 'period', label: 'Period', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('title', 'Report Name', 'text', [], true),
      field('category', 'Category', 'select', ['User', 'Organisation', 'Course', 'Revenue'], true),
      field('period', 'Date Range', 'select', ['Last 7 days', 'Last 30 days', 'This quarter', 'This year'], true),
      field('status', 'Status', 'select', ['Published', 'Draft'], true),
    ],
    stats: [
      { label: 'Active Learners', value: '12.8K', note: 'Frontend preview data' },
      { label: 'Course Completion', value: '68%', note: 'Frontend preview data' },
      { label: 'Monthly Revenue', value: '₹3.2L', note: 'Frontend preview data' },
      { label: 'Assessment Avg.', value: '72%', note: 'Frontend preview data' },
    ],
    rows: [
      { id: 1, title: 'December Growth Summary', category: 'User', period: 'This month', status: 'Published' },
      { id: 2, title: 'Course Completion Review', category: 'Course', period: 'Last 30 days', status: 'Published' },
      { id: 3, title: 'Quarterly Revenue Forecast', category: 'Revenue', period: 'This quarter', status: 'Draft' },
    ],
  }),
  settings: makeConfig({
    title: 'Platform Settings',
    description: 'Configure the frontend presentation and review platform preferences.',
    addLabel: '+ Add Preference',
    tableTitle: 'Platform Information',
    searchPlaceholder: 'Search preferences...',
    tabs: ['All', 'General', 'Branding', 'Security'],
    statuses: ['Active', 'Draft'],
    settings: true,
    columns: [
      { key: 'name', label: 'Setting', sortable: true },
      { key: 'category', label: 'Category', sortable: true },
      { key: 'value', label: 'Value', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('name', 'Setting Name', 'text', [], true),
      field('category', 'Category', 'select', ['General', 'Branding', 'Security'], true),
      field('value', 'Value', 'text', [], true),
      field('status', 'Status', 'select', ['Active', 'Draft'], true),
    ],
    stats: [
      { label: 'Platform', value: 'NEXORA', note: 'Learning ecosystem' },
      { label: 'Support Email', value: 'Live', note: 'Frontend preview data' },
      { label: 'Security Mode', value: 'Secure', note: 'Backend unchanged' },
      { label: 'Environment', value: 'Development', note: 'Frontend preview data' },
    ],
    rows: [
      { id: 1, name: 'Platform Name', category: 'General', value: 'NEXORA', status: 'Active' },
      { id: 2, name: 'Primary Brand', category: 'Branding', value: 'Soft Midnight Plum', status: 'Active' },
      { id: 3, name: 'Session Security', category: 'Security', value: 'JWT managed by backend', status: 'Active' },
    ],
  }),
  emailTemplates: makeConfig({
    title: 'Email Templates',
    description: 'Review and manage preview email templates and their delivery triggers.',
    addLabel: '+ Create Template',
    tableTitle: 'Email Templates',
    searchPlaceholder: 'Search templates...',
    tabs: ['All', 'Account', 'Learning', 'Billing'],
    statuses: ['Active', 'Draft', 'Inactive'],
    columns: [
      { key: 'name', label: 'Template', sortable: true },
      { key: 'category', label: 'Category', sortable: true },
      { key: 'trigger', label: 'Trigger', sortable: true },
      { key: 'subject', label: 'Subject', sortable: true },
      { key: 'status', label: 'Status', status: true },
    ],
    fields: [
      field('name', 'Template Name', 'text', [], true),
      field('category', 'Category', 'select', ['Account', 'Subscription', 'Payment', 'Notifications', 'Learning', 'Billing'], true),
      field('trigger', 'Delivery Trigger', 'text', [], true),
      field('subject', 'Email Subject', 'text', [], true),
      field('body', 'Template Body', 'textarea', [], true, true),
      field('status', 'Status', 'select', ['Active', 'Draft', 'Inactive'], true),
    ],
    stats: [
      { label: 'Templates', value: '5', note: 'Frontend preview records' },
      { label: 'Active', value: '4', note: 'Delivery API unavailable' },
      { label: 'Categories', value: '4', note: 'Account, subscription, payment, notifications' },
    ],
    rows: [
      { id: 1, name: 'Welcome Learner', category: 'Account', trigger: 'Account registration', subject: 'Welcome to NEXORA', body: 'Welcome to NEXORA. Your learning journey starts here.', status: 'Active' },
      { id: 2, name: 'Course Enrolment', category: 'Learning', trigger: 'Course enrolment', subject: 'You are enrolled in {{course}}', body: 'Your enrolment is confirmed.', status: 'Active' },
      { id: 3, name: 'Subscription Renewal', category: 'Billing', trigger: 'Renewal reminder', subject: 'Your subscription is renewing soon', body: 'Review your subscription renewal details.', status: 'Active' },
      { id: 4, name: 'Password Assistance', category: 'Account', trigger: 'Password reset request', subject: 'Reset your NEXORA password', body: 'Use the secure link to reset your password.', status: 'Draft' },
      { id: 5, name: 'Payment Receipt', category: 'Payment', trigger: 'Payment successful', subject: 'Your NEXORA payment receipt', body: 'We have received your payment. Your receipt is ready.', status: 'Active' },
    ],
  }),
  plans: moduleConfigs.plans,
})

export function PlansPage() { return <SubscriptionPlansPage /> }
export function SubscriptionsPage() { return <SubscriptionsManagementPage /> }
export function PaymentsPage() { return <PaymentsPageView /> }
export function ContentPage() { return <ContentPageView /> }
export function AssessmentsPage() { return <AssessmentsPageView /> }
export function AnalyticsPage() { return <AnalyticsPageView /> }
export function SupportPage() { return <SupportPageView /> }
export function SettingsPage() { return <SettingsPageView /> }
export function EmailTemplatesPage() { return <EmailTemplateGallery config={moduleConfigs.emailTemplates} /> }
