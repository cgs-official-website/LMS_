
import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { getDemoCourses, updateDemoCourseStatus } from '../data/demoLearningData.js'

const columns = [
  { key: 'title', label: 'Course', sortable: true },
  { key: 'category', label: 'Category', sortable: true },
  { key: 'instructor', label: 'Instructor', sortable: true },
  { key: 'organisation', label: 'Organisation', sortable: true },
  { key: 'duration', label: 'Duration', sortable: true },
  { key: 'enrolments', label: 'Enrolments', sortable: true },
  { key: 'status', label: 'Status', status: true },
  {
    key: 'createdAt',
    label: 'Created',
    sortable: true,
    render: (course) => new Date(course.createdAt).toLocaleDateString(),
  },
]

export default function CourseManagementPage() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortKey, setSortKey] = useState('createdAt')
  const [sortDirection, setSortDirection] = useState('desc')
  const [page, setPage] = useState(1)
  const [details, setDetails] = useState(null)

  const pageSize = 5

  function loadCourses() {
    try {
      setError('')
      setCourses(getDemoCourses())
    } catch (requestError) {
      setError(requestError.message || 'Unable to load demo courses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  const courseRows = useMemo(() => courses.map((course) => ({
    ...course,
    instructor: course.instructor?.name || 'Not assigned',
    organisation: course.organisation?.name || 'Platform-wide',
    duration: course.durationWeeks ? `${course.durationWeeks} weeks` : 'Not set',
    enrolments: course._count?.purchases ?? 0,
  })), [courses])

  const filteredCourses = useMemo(() => courseRows
    .filter((course) => !search.trim() || [
      course.title,
      course.category,
      course.instructor,
      course.organisation,
    ].some((value) =>
      String(value || '').toLowerCase().includes(search.trim().toLowerCase())
    ))
    .filter((course) => statusFilter === 'All' || course.status === statusFilter)
    .filter((course) => categoryFilter === 'All' || course.category === categoryFilter)
    .sort((first, second) => {
      const a = first[sortKey]
      const b = second[sortKey]

      const comparison = sortKey === 'createdAt' || sortKey === 'enrolments'
        ? (sortKey === 'createdAt'
            ? Date.parse(a) - Date.parse(b)
            : a - b)
        : String(a).localeCompare(String(b), undefined, { numeric: true })

      return comparison * (sortDirection === 'asc' ? 1 : -1)
    }),
  [courseRows, search, statusFilter, categoryFilter, sortKey, sortDirection])

  const pageCount = Math.max(1, Math.ceil(filteredCourses.length / pageSize))
  const visibleCourses = filteredCourses.slice(
    (page - 1) * pageSize,
    page * pageSize
  )

  function updateReviewStatus(course, status) {
    try {
      setError('')

      const updatedCourses = updateDemoCourseStatus(
        course.id,
        status,
        status === 'REJECTED' ? 'Rejected by Super Admin' : undefined
      )

      setCourses(updatedCourses)
      setDetails(null)
      setToast(`Demo course ${status.toLowerCase()} successfully`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to update demo course status')
    }
  }

  function sortBy(key) {
    if (sortKey === key) {
      setSortDirection((direction) =>
        direction === 'asc' ? 'desc' : 'asc'
      )
    } else {
      setSortKey(key)
      setSortDirection(key === 'createdAt' ? 'desc' : 'asc')
    }
  }

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="PLATFORM COURSE CATALOGUE"
        title="Course Management"
        description="Review instructor-submitted demo courses, approve publication and monitor the platform catalogue."
        status={loading ? 'Loading' : 'Demo Data'}
      />

      <section className="sa-metrics sa-metrics--preview">
        <StatCard
          label="Total courses"
          value={courses.length}
          note="Browser demo records"
        />
        <StatCard
          label="Published"
          value={courses.filter((course) => course.status === 'PUBLISHED').length}
          note="Approved and available"
        />
        <StatCard
          label="Submitted"
          value={courses.filter((course) => course.status === 'SUBMITTED').length}
          note="Awaiting review"
        />
      </section>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div>
            <h2>Platform course catalogue</h2>
            <p>{filteredCourses.length} courses · Browser demo mode</p>
          </div>

          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input
                type="search"
                placeholder="Course, instructor or organisation..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </label>

            <label className="sa-filter-control">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value)
                  setPage(1)
                }}
              >
                <option>All</option>
                {[...new Set(courseRows.map((course) => course.category).filter(Boolean))]
                  .sort()
                  .map((category) => (
                    <option key={category}>{category}</option>
                  ))}
              </select>
            </label>

            <label className="sa-filter-control">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value)
                  setPage(1)
                }}
              >
                <option>All</option>
                {[...new Set(courseRows.map((course) => course.status))]
                  .sort()
                  .map((status) => (
                    <option key={status} value={status}>
                      {status.replaceAll('_', ' ')}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        </div>

        {error && (
          <p className="sa-form-error" role="alert">{error}</p>
        )}

        {loading && <p>Loading demo courses...</p>}

        {!loading && (
          <DataTable
            columns={columns}
            rows={visibleCourses}
            onView={setDetails}
            getStatus={(value) => (
              <StatusBadge value={value.replaceAll('_', ' ')} />
            )}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={sortBy}
          />
        )}

        {filteredCourses.length > 0 && (
          <div className="sa-pagination">
            <p>
              Showing {(page - 1) * pageSize + 1}–
              {Math.min(page * pageSize, filteredCourses.length)} of {filteredCourses.length}
            </p>

            <div>
              <button
                type="button"
                className="sa-modal-cancel"
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>

              <span>{page} / {pageCount}</span>

              <button
                type="button"
                className="sa-modal-cancel"
                disabled={page === pageCount}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(details)}
        title={details?.title || 'Course details'}
        eyebrow="COURSE REVIEW · DEMO"
        onClose={() => setDetails(null)}
        size="wide"
      >
        {details && (
          <div className="sa-details-grid">
            <div>
              <span>Category</span>
              <strong>{details.category || 'Not specified'}</strong>
            </div>

            <div>
              <span>Instructor</span>
              <strong>{details.instructor}</strong>
            </div>

            <div>
              <span>Organisation</span>
              <strong>{details.organisation}</strong>
            </div>

            <div>
              <span>Duration</span>
              <strong>{details.duration}</strong>
            </div>

            <div>
              <span>Purchases</span>
              <strong>{details.enrolments.toLocaleString()}</strong>
            </div>

            <div>
              <span>Status</span>
              <StatusBadge value={details.status.replaceAll('_', ' ')} />
            </div>

            <div>
              <span>Created</span>
              <strong>{new Date(details.createdAt).toLocaleDateString()}</strong>
            </div>

            {details.rejectionReason && (
              <div className="sa-form-field-full">
                <span>Review note</span>
                <strong>{details.rejectionReason}</strong>
              </div>
            )}

            <div className="sa-form-field-full">
              <span>Description</span>
              <strong>{details.description || 'No description provided'}</strong>
            </div>

            <div className="sa-org-modal-actions">
              <button
                type="button"
                className="sa-modal-cancel"
                onClick={() => setDetails(null)}
              >
                Close
              </button>

              {details.status === 'SUBMITTED' && (
                <>
                  <button
                    type="button"
                    className="sa-modal-cancel"
                    onClick={() => updateReviewStatus(details, 'REJECTED')}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="sa-primary-button"
                    onClick={() => updateReviewStatus(details, 'APPROVED')}
                  >
                    Approve
                  </button>
                </>
              )}

              {details.status === 'APPROVED' && (
                <button
                  type="button"
                  className="sa-primary-button"
                  onClick={() => updateReviewStatus(details, 'PUBLISHED')}
                >
                  Publish
                </button>
              )}

              {!['ARCHIVED', 'REJECTED'].includes(details.status) && (
                <button
                  type="button"
                  className="sa-modal-cancel"
                  onClick={() => updateReviewStatus(details, 'ARCHIVED')}
                >
                  Archive
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}
