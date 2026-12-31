
import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'
import { apiRequest } from '../../services/api.js'

const columns = [
  { key: 'title', label: 'Content', sortable: true },
  { key: 'instructor', label: 'Instructor', sortable: true },
  { key: 'course', label: 'Course', sortable: true },
  { key: 'type', label: 'Type', sortable: true },
  {
    key: 'createdAt',
    label: 'Uploaded',
    sortable: true,
    render: (item) => new Date(item.createdAt).toLocaleDateString(),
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
  const [sortKey, setSortKey] = useState('createdAt')
  const [sortDirection, setSortDirection] = useState('desc')
  const [saving, setSaving] = useState(false)

  const loadContent = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/super-admin/content')
      setContent(
        (Array.isArray(data.contents) ? data.contents : []).map((item) => ({
          ...item,
          instructor: item.instructor?.name || 'Not assigned',
          course: item.course?.title || 'Unknown course',
        }))
      )
    } catch (requestError) {
      setError(requestError.message || 'Unable to load content')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadContent()
  }, [loadContent])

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

        const comparison = sortKey === 'createdAt'
          ? new Date(firstValue) - new Date(secondValue)
          : String(firstValue).localeCompare(String(secondValue), undefined, { numeric: true })

        return comparison * (sortDirection === 'asc' ? 1 : -1)
      })
  }, [content, search, typeFilter, statusFilter, sortKey, sortDirection])

  async function reviewContent(item, status) {
    try {
      setSaving(true)
      setError('')

      const data = await apiRequest(`/super-admin/content/${item.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })

      setContent((current) => current.map((record) =>
        record.id === item.id
          ? {
              ...record,
              ...data.content,
              instructor: record.instructor,
              course: record.course,
            }
          : record
      ))
      setDetails(null)
      setToast(`Content ${status.toLowerCase().replaceAll('_', ' ')}`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to update content status')
    } finally {
      setSaving(false)
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDirection(key === 'createdAt' ? 'desc' : 'asc')
    }
  }

  return (
    <div className="sa-dashboard">
      <PageHeader
        eyebrow="INSTRUCTOR CONTENT MODERATION"
        title="Content Management"
        description="Review instructor-provided learning materials and manage publication status."
        status={loading ? 'Loading' : error ? 'Connection Error' : 'Live Data'}
      />

      <section className="sa-metrics sa-metrics--preview">
        <StatCard
          label="Instructor uploads"
          value={content.length}
          note="Platform content records"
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
            <p>{visibleContent.length} records</p>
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
        {loading && <p>Loading content...</p>}

        {!loading && !content.length && !error && (
          <p className="sa-empty-state">No instructor content has been uploaded yet.</p>
        )}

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
        eyebrow="INSTRUCTOR UPLOAD · MODERATION"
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
                <strong>{formatDateTime(details.createdAt)}</strong>
              </div>

              <div>
                <span>Status</span>
                <StatusBadge value={details.status.replaceAll('_', ' ')} />
              </div>

              <div>
                <span>Material</span>
                <strong>{details.materialUrl || details.storageKey || 'No file reference'}</strong>
              </div>

              {details.reviewedAt && (
                <div>
                  <span>Last reviewed</span>
                  <strong>{formatDateTime(details.reviewedAt)}</strong>
                </div>
              )}

              <div className="sa-content-description">
                <span>Description</span>
                <strong>{details.description || 'No description provided'}</strong>
              </div>
            </div>

            <div className="sa-org-modal-actions">
              <button
                type="button"
                className="sa-modal-cancel"
                disabled={saving}
                onClick={() => setDetails(null)}
              >
                Close
              </button>

              {details.status === 'DRAFT' && (
                <button
                  type="button"
                  className="sa-modal-cancel"
                  disabled={saving}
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
                    disabled={saving}
                    onClick={() => reviewContent(details, 'REJECTED')}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="sa-primary-button"
                    disabled={saving}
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
                  disabled={saving}
                  onClick={() => reviewContent(details, 'PUBLISHED')}
                >
                  Publish
                </button>
              )}

              {details.status === 'REJECTED' && (
                <button
                  type="button"
                  className="sa-modal-cancel"
                  disabled={saving}
                  onClick={() => reviewContent(details, 'DRAFT')}
                >
                  Return to draft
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
