
import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { getDemoContent, updateDemoContentStatus } from '../data/demoLearningData.js'

const columns = [
  { key: 'title', label: 'Content', sortable: true },
  { key: 'instructor', label: 'Instructor', sortable: true },
  { key: 'course', label: 'Course', sortable: true },
  { key: 'type', label: 'Type', sortable: true },
  {
    key: 'uploadedAt',
    label: 'Uploaded',
    sortable: true,
    render: (item) => new Date(item.uploadedAt).toLocaleDateString(),
  },
  { key: 'status', label: 'Status', status: true },
]

const formatDateTime = (date) => new Date(date).toLocaleString()

export default function ContentPage() {
  const [content, setContent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [details, setDetails] = useState(null)
  const [sortKey, setSortKey] = useState('uploadedAt')
  const [sortDirection, setSortDirection] = useState('desc')

  function loadContent() {
    try {
      setError('')
      const records = getDemoContent()

      setContent(records.map((item) => ({
        ...item,
        uploadedAt: item.createdAt,
        statusLabel: item.status.replaceAll('_', ' '),
      })))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load demo content')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadContent()
  }, [])

  const visibleContent = useMemo(() => {
    const term = search.trim().toLowerCase()

    return content
      .filter((item) => !term || [
        item.title,
        item.instructor,
        item.course,
        item.type,
        item.status,
      ].some((value) => String(value || '').toLowerCase().includes(term)))
      .filter((item) => typeFilter === 'All' || item.type === typeFilter)
      .filter((item) => statusFilter === 'All' || item.status === statusFilter)
      .sort((first, second) => {
        const firstValue = first[sortKey]
        const secondValue = second[sortKey]

        const comparison = sortKey === 'uploadedAt'
          ? new Date(firstValue) - new Date(secondValue)
          : String(firstValue).localeCompare(String(secondValue), undefined, { numeric: true })

        return comparison * (sortDirection === 'asc' ? 1 : -1)
      })
  }, [content, search, typeFilter, statusFilter, sortKey, sortDirection])

  function reviewContent(item, status) {
    try {
      const updatedContent = updateDemoContentStatus(item.id, status)

      setContent(updatedContent.map((record) => ({
        ...record,
        uploadedAt: record.createdAt,
        statusLabel: record.status.replaceAll('_', ' '),
      })))

      setDetails(null)
      setToast(`Demo content ${status.toLowerCase().replaceAll('_', ' ')} successfully`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to update demo content status')
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDirection(key === 'uploadedAt' ? 'desc' : 'asc')
    }
  }

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="INSTRUCTOR CONTENT MODERATION"
        title="Content Management"
        description="Review instructor-provided learning materials and manage publication status."
        status={loading ? 'Loading' : 'Demo Data'}
      />

      <section className="sa-metrics sa-metrics--preview">
        <StatCard
          label="Instructor uploads"
          value={content.length}
          note="Browser demo records"
        />
        <StatCard
          label="Published"
          value={content.filter((item) => item.status === 'PUBLISHED').length}
          note="Available to eligible learners"
        />
        <StatCard
          label="Needs review"
          value={content.filter((item) => item.status === 'UNDER_REVIEW').length}
          note="Instructor submissions"
        />
      </section>

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div>
            <h2>Instructor-provided learning content</h2>
            <p>{visibleContent.length} records · Browser demo mode</p>
          </div>

          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input
                type="search"
                placeholder="Search title, instructor or course..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label className="sa-filter-control">
              <span>Type</span>
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option>All</option>
                {[...new Set(content.map((item) => item.type))].sort().map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>

            <label className="sa-filter-control">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option>All</option>
                {[...new Set(content.map((item) => item.status))].sort().map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {error && <p className="sa-form-error" role="alert">{error}</p>}
        {loading && <p>Loading demo content...</p>}

        {!loading && (
          <DataTable
            columns={columns}
            rows={visibleContent}
            onView={setDetails}
            getStatus={(value) => (
              <StatusBadge value={value.replaceAll('_', ' ')} />
            )}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={handleSort}
          />
        )}
      </section>

      <Modal
        open={Boolean(details)}
        title={details?.title || 'Content details'}
        eyebrow="INSTRUCTOR UPLOAD · DEMO MODERATION"
        onClose={() => setDetails(null)}
        size="wide"
      >
        {details && (
          <div className="sa-content-details">
            <div className="sa-details-grid">
              <div>
                <span>Instructor</span>
                <strong>{details.instructor}</strong>
              </div>

              <div>
                <span>Course</span>
                <strong>{details.course}</strong>
              </div>

              <div>
                <span>Content type</span>
                <strong>{details.type}</strong>
              </div>

              <div>
                <span>Uploaded</span>
                <strong>{formatDateTime(details.uploadedAt)}</strong>
              </div>

              <div>
                <span>Status</span>
                <StatusBadge value={details.statusLabel} />
              </div>

              <div>
                <span>Demo file</span>
                <strong>{details.fileName}</strong>
              </div>

              <div className="sa-content-description">
                <span>Description</span>
                <strong>{details.description}</strong>
              </div>
            </div>

            <div className="sa-org-modal-actions">
              <button
                type="button"
                className="sa-modal-cancel"
                onClick={() => setDetails(null)}
              >
                Close
              </button>

              {details.status === 'DRAFT' && (
                <button
                  type="button"
                  className="sa-modal-cancel"
                  onClick={() => reviewContent(details, 'UNDER_REVIEW')}
                >
                  Mark for review
                </button>
              )}

              {details.status === 'UNDER_REVIEW' && (
                <>
                  <button
                    type="button"
                    className="sa-modal-cancel"
                    onClick={() => reviewContent(details, 'REJECTED')}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="sa-primary-button"
                    onClick={() => reviewContent(details, 'APPROVED')}
                  >
                    Approve
                  </button>
                </>
              )}

              {details.status === 'APPROVED' && (
                <button
                  type="button"
                  className="sa-primary-button"
                  onClick={() => reviewContent(details, 'PUBLISHED')}
                >
                  Publish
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
