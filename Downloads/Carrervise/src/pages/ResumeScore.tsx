import { getResume, resumeText } from '../lib/storage'

export default function ResumeScore() {
  const resume = getResume()
  const text = resumeText(resume)
  const checks = [{ label: 'Contact info', ok: !!resume?.personal }, { label: 'Work experience', ok: (resume?.experience || '').length > 200 }, { label: 'Education', ok: !!resume?.education }, { label: 'Skills keywords', ok: (resume?.skills || '').split(/,|\n/).filter(Boolean).length >= 5 }, { label: 'ATS readability', ok: text.length > 800 }]
  const score = checks.filter((c) => c.ok).length * 20
  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: '1100px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>Resume Score</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>ATS score, section breakdown, and improvement plan.</p>
      </div>
      <div className="cv-card" style={{ padding: '24px 28px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif' }}>Overall ATS Score</h3>
          <span style={{ padding: '8px 20px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '24px', fontSize: '24px', fontWeight: 700, color: '#10B981', fontFamily: 'Inter, sans-serif' }}>{score}/100</span>
        </div>
        <div style={{ height: '8px', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.1)', marginBottom: '0' }}>
          <div style={{ height: '100%', borderRadius: '4px', background: '#10B981', width: `${score}%` }} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: '20px', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
        <section className="cv-card" style={{ padding: '24px 28px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', marginBottom: '16px', fontFamily: 'Inter, sans-serif' }}>Section Breakdown</h3>
          {checks.map((check) => (
            <p key={check.label} style={{ marginTop: '12px', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontFamily: 'Inter, sans-serif', background: check.ok ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', border: check.ok ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)', color: check.ok ? '#10B981' : '#ef4444' }}>
              {check.ok ? '✓' : '✗'} {check.label}
            </p>
          ))}
        </section>
        <section className="cv-card" style={{ padding: '24px 28px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', marginBottom: '16px', fontFamily: 'Inter, sans-serif' }}>Specific Improvements</h3>
          <ul style={{ marginTop: '12px', listStyle: 'disc', paddingLeft: '20px', color: '#94A3B8', fontSize: '14px', fontFamily: 'Inter, sans-serif', lineHeight: 1.7 }}>
            <li style={{ marginBottom: '8px' }}>Add exact target-role keywords from job descriptions.</li>
            <li style={{ marginBottom: '8px' }}>Start bullets with action verbs and include measurable outcomes.</li>
            <li style={{ marginBottom: '8px' }}>Keep formatting single-column and ATS-friendly.</li>
            <li>Use a skills section with 8-12 relevant keywords.</li>
          </ul>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', marginTop: '24px', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>Before / After AI Optimization</h3>
          <p style={{ marginTop: '8px', color: '#94A3B8', fontSize: '14px', fontFamily: 'Inter, sans-serif', lineHeight: 1.7 }}>Before: generic resume bullets. After: role-specific bullets with keywords, metrics, and clear business impact.</p>
        </section>
      </div>
    </div>
  )
}
