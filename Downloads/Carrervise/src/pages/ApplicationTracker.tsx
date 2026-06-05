import { getApplications, saveApplications, type Application } from '../lib/storage'
import { Briefcase, CalendarCheck, Handshake, XCircle, GripVertical } from 'lucide-react'

const columns: { status: Application['status']; label: string; color: string; icon: React.ReactNode }[] = [
  { status: 'Applied', label: 'Applied', color: '#185FA5', icon: <Briefcase size={14} /> },
  { status: 'Interview', label: 'Interview', color: '#0FB87A', icon: <CalendarCheck size={14} /> },
  { status: 'Offer', label: 'Offer', color: '#F59E0B', icon: <Handshake size={14} /> },
  { status: 'Rejected', label: 'Rejected', color: '#ef4444', icon: <XCircle size={14} /> },
]

export default function ApplicationTracker() {
  const apps = getApplications()
  const move = (app: Application, status: Application['status']) => {
    saveApplications(apps.map((item) => (item.id === app.id ? { ...item, status } : item)))
    location.reload()
  }

  return (
    <div className="cv-page cv-fade-in">
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(24,95,165,0.12)', border: '1px solid rgba(24,95,165,0.25)', borderRadius: '20px', marginBottom: '12px' }}>
          <Briefcase size={12} color="#185FA5" />
          <span style={{ fontSize: '12px', color: '#185FA5', fontWeight: 600, fontFamily: 'Sora, sans-serif' }}>Application Tracker</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#F0F4F8', marginBottom: '6px' }}>Application Tracker</h1>
        <p style={{ fontSize: '14px', color: '#7B8FA6' }}>Track every application so no opportunity slips through.</p>
      </div>

      {/* Summary row */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {columns.map(({ status, label, color }) => {
          const count = apps.filter((a) => a.status === status).length
          return (
            <div key={status} className="cv-card-flat" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
              <span style={{ fontSize: '13px', color: '#7B8FA6' }}>{label}</span>
              <span style={{ fontSize: '16px', fontWeight: 700, color: '#F0F4F8', fontFamily: 'Sora, sans-serif' }}>{count}</span>
            </div>
          )
        })}
      </div>

      {/* Kanban board */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {columns.map(({ status, label, color, icon }) => (
          <section
            key={status}
            className="cv-card-flat"
            style={{ minHeight: '480px', padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            {/* Column header */}
            <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(24,95,165,0.15)', display: 'flex', alignItems: 'center', gap: '8px', background: `${color}10` }}>
              <span style={{ color }}>{icon}</span>
              <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '14px', color: '#F0F4F8', flex: 1 }}>{label}</h3>
              <span style={{ fontSize: '12px', fontWeight: 700, color, background: `${color}20`, border: `1px solid ${color}30`, borderRadius: '20px', padding: '2px 8px' }}>
                {apps.filter((a) => a.status === status).length}
              </span>
            </div>

            {/* Cards */}
            <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
              {apps.filter((app) => app.status === status).map((app) => (
                <article
                  key={app.id}
                  style={{
                    background: 'linear-gradient(135deg, #0F1E35 0%, #0d2540 100%)',
                    border: '1px solid rgba(24,95,165,0.25)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    transition: 'border-color 0.2s, transform 0.2s',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(24,95,165,0.5)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(24,95,165,0.25)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                    <GripVertical size={14} color="#4A5A70" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <h4 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '13px', color: '#F0F4F8', flex: 1 }}>{app.title}</h4>
                  </div>
                  <p style={{ fontSize: '12px', color: '#7B8FA6', marginBottom: '10px', paddingLeft: '22px' }}>{app.company}</p>
                  <div style={{ paddingLeft: '22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    {app.matchScore !== null ? (
                      <span className={app.matchScore >= 80 ? 'cv-badge-success' : app.matchScore >= 50 ? 'cv-badge-warning' : 'cv-badge-blue'} style={{ fontSize: '11px' }}>
                        {app.matchScore}% match
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', color: '#7B8FA6' }}>No resume</span>
                    )}
                    <select
                      className="cv-input"
                      value={app.status}
                      onChange={(e) => move(app, e.target.value as Application['status'])}
                      style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '8px', width: 'auto' }}
                    >
                      {columns.map(({ status: s }) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </article>
              ))}
              {!apps.filter((app) => app.status === status).length && (
                <div style={{ textAlign: 'center', paddingTop: '32px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(24,95,165,0.08)', border: '1px solid rgba(24,95,165,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                    {icon}
                  </div>
                  <p style={{ fontSize: '12px', color: '#4A5A70' }}>No cards yet</p>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      <style>{`
        @media (max-width: 900px) {
          .tracker-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 560px) {
          .tracker-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
