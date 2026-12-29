import { EmptyState } from './UI.jsx'

export default function DataTable({ columns, rows, onView, onDelete, getStatus, sortKey, sortDirection, onSort }) {
  return (
    <div className="sa-table-wrapper">
      <table className="sa-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>
                {column.sortable ? (
                  <button
                    type="button"
                    className="sa-sort-button"
                    onClick={() => onSort(column.key)}
                  >
                    {column.label}
                    {sortKey === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                  </button>
                ) : column.label}
              </th>
            ))}
            {(onView || onDelete) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.key}>
                  {column.status ? getStatus(row[column.key]) : column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
              {(onView || onDelete) && (
                <td>
                  <div className="sa-row-actions">
                    {onView && <button type="button" className="sa-view-button" onClick={() => onView(row)}>View</button>}
                    {onDelete && <button type="button" className="sa-icon-button sa-icon-button--danger" onClick={() => onDelete(row)} aria-label={`Delete ${row.name || row.title || row.id}`}>Delete</button>}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <EmptyState />}
    </div>
  )
}
