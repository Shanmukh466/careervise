interface FilterCardProps {
  label: string
  value: string
  onEdit?: () => void
  green?: boolean
}

export default function FilterCard({ label, value, onEdit, green }: FilterCardProps) {
  return (
    <div
      style={{
        background: green ? 'rgba(16, 185, 129, 0.15)' : '#111827',
        border: `1px solid ${green ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
        borderRadius: '12px',
        padding: '14px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div>
        <div style={{ color: '#94A3B8', fontSize: '12px', marginBottom: '4px' }}>{label}</div>
        <div style={{ color: '#F9FAFB', fontSize: '15px', fontWeight: 500 }}>{value}</div>
      </div>
      <button
        onClick={onEdit}
        style={{
          background: 'rgba(255, 255, 255, 0.08)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '20px',
          color: '#94A3B8',
          fontSize: '13px',
          padding: '4px 12px',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)'
          e.currentTarget.style.color = '#FFFFFF'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
          e.currentTarget.style.color = '#94A3B8'
        }}
      >
        Edit
      </button>
    </div>
  )
}
