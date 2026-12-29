
function StudentModulePlaceholder({ title }) {
  return (
    <div
      style={{
        minHeight: '260px',
        padding: '30px',
        background: '#FFFFFF',
        borderRadius: '14px',
        boxSizing: 'border-box',
      }}
    >
      <span
        style={{
          color: '#C9825B',
          fontSize: '12px',
          fontWeight: '700',
          letterSpacing: '1px',
        }}
      >
        NEXORA STUDENT PORTAL
      </span>

      <h1 style={{ color: '#493347', marginTop: '14px' }}>
        {title}
      </h1>

      <p style={{ color: '#665B63' }}>
        This module is being developed. It will be available soon.
      </p>
    </div>
  )
}

export default StudentModulePlaceholder
