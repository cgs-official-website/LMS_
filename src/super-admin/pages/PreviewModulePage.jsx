import { useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { ConfirmationModal, Modal, PageHeader, StatCard, StatusBadge, Toast } from '../components/UI.jsx'

export default function PreviewModulePage({ config }) {
  const [rows, setRows] = useState(config.rows)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [activeTab, setActiveTab] = useState(config.tabs?.[0] || 'All')
  const [formOpen, setFormOpen] = useState(false)
  const [detailsRow, setDetailsRow] = useState(null)
  const [deleteRow, setDeleteRow] = useState(null)
  const [editingRow, setEditingRow] = useState(null)
  const [form, setForm] = useState({})
  const [toast, setToast] = useState('')
  const [sortKey, setSortKey] = useState(config.columns[0]?.key || 'name')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(1)
  const pageSize = 7

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    const tabFilter = activeTab === 'All' ? '' : activeTab
    return rows
      .filter((row) => {
        const searchable = Object.values(row).join(' ').toLowerCase()
        return !term || searchable.includes(term)
      })
      .filter((row) => statusFilter === 'All' || row.status === statusFilter)
      .filter((row) => !tabFilter || row.status === tabFilter || row.category === tabFilter)
      .sort((a, b) => {
        const first = String(a[sortKey] ?? '').toLowerCase()
        const second = String(b[sortKey] ?? '').toLowerCase()
        if (first === second) return 0
        return (first > second ? 1 : -1) * (sortDirection === 'asc' ? 1 : -1)
      })
  }, [rows, search, statusFilter, activeTab, sortKey, sortDirection])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  function openCreate() {
    const blank = Object.fromEntries(config.fields.map((field) => [field.name, field.default ?? '']))
    setEditingRow(null)
    setForm(blank)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditingRow(row)
    setForm(Object.fromEntries(config.fields.map((field) => [field.name, row[field.name] ?? ''])))
    setFormOpen(true)
  }

  function handleSort(key) {
    if (sortKey === key) setSortDirection((value) => (value === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const titleField = config.fields.find((field) => field.name === 'name' || field.name === 'title')
    const title = titleField ? form[titleField.name] : ''
    if (!String(title || '').trim()) return

    if (editingRow) {
      setRows((previous) => previous.map((row) => (row.id === editingRow.id ? { ...row, ...form } : row)))
      setToast(`${title || 'Record'} updated in the preview workspace`)
    } else {
      setRows((previous) => [{ id: Date.now(), status: form.status || 'Draft', ...form }, ...previous])
      setToast(`${title || 'Record'} added to the preview workspace`)
    }
    setFormOpen(false)
  }

  function confirmDelete() {
    setRows((previous) => previous.filter((row) => row.id !== deleteRow.id))
    setToast(`${deleteRow.name || deleteRow.title || 'Record'} deleted from preview data`)
    setDeleteRow(null)
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  return (
    <div className="sa-dashboard sa-preview-page">
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        status="Preview Data"
        action={!config.hideCreate ? <button type="button" className="sa-primary-button" onClick={openCreate}>{config.addLabel}</button> : null}
      />

      <section className="sa-metrics sa-metrics--preview">
        {config.stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} note={stat.note} />
        ))}
      </section>

      {config.tabs && (
        <div className="sa-tabs" role="tablist" aria-label={`${config.title} filters`}>
          {config.tabs.map((tab) => (
            <button
              type="button"
              key={tab}
              className={activeTab === tab ? 'sa-tab sa-tab--active' : 'sa-tab'}
              onClick={() => { setActiveTab(tab); setStatusFilter('All'); setPage(1) }}
            >
              {tab}
              {tab !== 'All' && <span>{rows.filter((row) => row.status === tab || row.category === tab).length}</span>}
            </button>
          ))}
        </div>
      )}

      {config.analytics && (
        <section className="sa-analytics-grid">
          {config.analytics.map((chart) => (
            <article className="sa-chart-card" key={chart.title}>
              <div className="sa-chart-card-heading">
                <div>
                  <p>{chart.label}</p>
                  <h2>{chart.title}</h2>
                </div>
                <button type="button" className="sa-secondary-button">Export</button>
              </div>
              <div className="sa-bar-chart" aria-label={chart.title}>
                {chart.values.map((value, index) => (
                  <div className="sa-bar-column" key={`${chart.title}-${index}`}>
                    <span className="sa-bar-value">{value}%</span>
                    <div className="sa-bar" style={{ height: `${Math.max(18, value)}%` }} />
                    <small>{chart.labels[index]}</small>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}

      {config.settings && (
        <SettingsPanel />
      )}

      <section className="sa-dashboard-section sa-data-section">
        <div className="sa-table-toolbar">
          <div>
            <h2>{config.tableTitle}</h2>
            <p>{filteredRows.length} records · changes are stored only for this session</p>
          </div>
          <div className="sa-toolbar-controls">
            <label className="sa-search-control">
              <span>Search</span>
              <input
                type="search"
                placeholder={config.searchPlaceholder}
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              />
            </label>
            <label className="sa-filter-control">
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
                <option>All</option>
                {config.statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>
        </div>

        <DataTable
          columns={config.columns}
          rows={visibleRows}
          onView={setDetailsRow}
          onDelete={setDeleteRow}
          getStatus={(value) => <StatusBadge value={value} />}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
        />

        {filteredRows.length > 0 && (
          <div className="sa-pagination">
            <p>Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</p>
            <div>
              <button type="button" className="sa-modal-cancel" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <span>{page} / {pageCount}</span>
              <button type="button" className="sa-modal-cancel" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}>Next</button>
            </div>
          </div>
        )}
      </section>

      <Modal open={formOpen} title={editingRow ? `Edit ${config.title.replace(' Management', '')}` : config.addLabel.replace(/^\+ /, '')} eyebrow={config.eyebrow} onClose={() => setFormOpen(false)} size="wide">
        <form className="sa-org-form" onSubmit={handleSubmit}>
          {config.fields.map((field) => (
            <label key={field.name} className={field.full ? 'sa-form-field-full' : ''}>
              {field.label}
              {field.type === 'select' ? (
                <select name={field.name} value={form[field.name] ?? ''} onChange={updateField} required={field.required}>
                  {field.options.map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea name={field.name} value={form[field.name] ?? ''} onChange={updateField} placeholder={field.placeholder} required={field.required} />
              ) : (
                <input name={field.name} type={field.type || 'text'} value={form[field.name] ?? ''} onChange={updateField} placeholder={field.placeholder} required={field.required} />
              )}
            </label>
          ))}
          <div className="sa-org-modal-actions">
            <button type="button" className="sa-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="sa-primary-button">{editingRow ? 'Save Changes' : 'Save Preview Record'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailsRow)} title={detailsRow?.name || detailsRow?.title || 'Record Details'} eyebrow="PREVIEW DETAILS" onClose={() => setDetailsRow(null)}>
        {detailsRow && (
          <>
            <div className="sa-details-grid">
              {Object.entries(detailsRow).filter(([key]) => key !== 'id').map(([key, value]) => (
                <div key={key}>
                  <span>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}</span>
                  {key === 'status' ? <StatusBadge value={value} /> : <strong>{String(value)}</strong>}
                </div>
              ))}
            </div>
            {!config.readOnly && (
              <div className="sa-org-modal-actions">
                <button type="button" className="sa-modal-cancel" onClick={() => setDetailsRow(null)}>Close</button>
                <button type="button" className="sa-primary-button" onClick={() => { openEdit(detailsRow); setDetailsRow(null) }}>Edit</button>
              </div>
            )}
          </>
        )}
      </Modal>

      <ConfirmationModal
        open={Boolean(deleteRow)}
        title="Delete preview record?"
        message={`Remove "${deleteRow?.name || deleteRow?.title || 'this record'}" from the local preview workspace? This only removes preview data.`}
        confirmLabel="Delete Record"
        onConfirm={confirmDelete}
        onClose={() => setDeleteRow(null)}
      />
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}

function SettingsPanel() {
  const [enabled, setEnabled] = useState({ notifications: true, email: true, security: false })
  return (
    <section className="sa-settings-grid">
      {[
        ['notifications', 'Notification Settings', 'Configure platform announcements and alerts.'],
        ['email', 'Email Settings', 'Review sender, templates and delivery preferences.'],
        ['security', 'Security Settings', 'Preview security controls without changing authentication.'],
      ].map(([key, title, description]) => (
        <article className="sa-setting-card" key={key}>
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <button
            type="button"
            className={`sa-toggle ${enabled[key] ? 'sa-toggle--on' : ''}`}
            onClick={() => setEnabled((previous) => ({ ...previous, [key]: !previous[key] }))}
            aria-label={`Toggle ${title}`}
          >
            <span />
          </button>
        </article>
      ))}
    </section>
  )
}
