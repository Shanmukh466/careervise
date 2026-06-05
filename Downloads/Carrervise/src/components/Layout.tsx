import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LogOut, User, CheckCircle2 } from 'lucide-react'

const navItems = [
  { to: '/app', label: 'Home' },
  { to: '/app/jobs', label: 'Job Hunt' },
  { to: '/app/resume', label: 'Resume' },
  { to: '/app/cover-letter', label: 'Cover Letter' },
  { to: '/app/linkedin', label: 'LinkedIn' },
  { to: '/app/interview', label: 'Interview' },
  { to: '/app/tracker', label: 'Tracker' },
  { to: '/app/settings', label: 'Settings' },
]

export default function Layout() {
  const { signOut, profile } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#080D1A' }}>
      {/* ── Fixed Top Navigation (Drivetube style) ── */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          height: '60px',
          background: '#080D1A',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          gap: '16px',
        }}
      >
        {/* Left: Logo + Brand */}
        <NavLink
          to="/app"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          {/* White checkmark circle logo */}
          <div
            style={{
              width: '32px',
              height: '32px',
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={18} color="#10B981" />
          </div>
          <div style={{ lineHeight: 1.2 }}>
            <div
              style={{
                fontFamily: 'Inter, sans-serif',
                fontWeight: 700,
                fontSize: '16px',
                color: '#FFFFFF',
              }}
            >
              Careervise
            </div>
            <div style={{ fontSize: '11px', color: '#94A3B8' }}>
              Apply smarter. Land faster.
            </div>
          </div>
        </NavLink>

        {/* Center: Dark rounded pill container with nav items */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            background: '#111827',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
            padding: '4px',
            overflow: 'hidden',
          }}
          className="cv-top-nav"
        >
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                padding: '6px 14px',
                borderRadius: '8px',
                fontFamily: 'Inter, sans-serif',
                fontWeight: isActive ? 600 : 400,
                fontSize: '13px',
                color: isActive ? '#FFFFFF' : '#94A3B8',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                background: isActive ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
                borderBottom: isActive ? '2px solid #FFFFFF' : '2px solid transparent',
                whiteSpace: 'nowrap',
              })}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Community button + user avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <button
            className="cv-btn-dark"
            style={{ padding: '6px 14px', fontSize: '13px' }}
          >
            Community
          </button>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            title={profile.full_name || 'Profile'}
          >
            <User size={16} color="#94A3B8" />
          </div>
          <button
            onClick={handleSignOut}
            className="cv-btn-dark"
            style={{ padding: '6px 14px', fontSize: '13px' }}
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {/* ── Responsive nav hide on mobile ── */}
      <style>{`
        @media (max-width: 900px) {
          .cv-top-nav { display: none !important; }
        }
      `}</style>

      {/* ── Page content ── */}
      <main style={{ paddingTop: '60px', minHeight: '100vh', background: '#080D1A' }}>
        <Outlet />
      </main>
    </div>
  )
}
