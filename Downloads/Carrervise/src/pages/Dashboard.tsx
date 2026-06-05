import { Search, Sparkles, SlidersHorizontal, ExternalLink, Bookmark } from 'lucide-react'
import FilterCard from '../components/FilterCard'

export default function Dashboard() {

  return (
    <div style={{ padding: '40px 48px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* ── Hero Section (Drivetube style) ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '32px', marginBottom: '40px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={20} color="#10B981" />
            </div>
          </div>
          <h1 style={{ fontSize: '36px', fontWeight: 700, color: '#FFFFFF', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>
            Careervise Job Board
          </h1>
          <p style={{ fontSize: '15px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
            50,000+ verified roles across global markets · Free to search
          </p>
        </div>

        {/* Total jobs card */}
        <div style={{ background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderTop: '3px solid #10B981', borderRadius: '16px', padding: '24px', minWidth: '200px' }}>
          <div style={{ fontSize: '13px', color: '#94A3B8', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>Total jobs</div>
          <div style={{ fontSize: '48px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1, fontFamily: 'Inter, sans-serif' }}>50K+</div>
          <div style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px', fontFamily: 'Inter, sans-serif' }}>verified roles indexed</div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={20} color="#94A3B8" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search roles, companies, tools or keywords"
            style={{
              width: '100%',
              padding: '16px 16px 16px 48px',
              background: '#111827',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              color: '#FFFFFF',
              fontSize: '15px',
              fontFamily: 'Inter, sans-serif',
            }}
          />
        </div>
      </div>

      {/* ── Refine Results Section ── */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <SlidersHorizontal size={18} color="#94A3B8" />
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif' }}>Refine results</h2>
        </div>

        {/* Filter Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <FilterCard label="Region" value="All markets" />
          <FilterCard label="Domain" value="Any industry" />
          <FilterCard label="Experience" value="Any level" />
          <FilterCard label="Compensation" value="No minimum set" />
          <FilterCard label="Visa support" value="Any" green />
          <FilterCard label="Posted" value="Any time" />
          <FilterCard label="Application Time" value="Default" />
          <FilterCard label="Results density" value="24 per page" />
        </div>
      </div>

      {/* ── Active Filters Status ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
          No active filters yet. Use the controls above to narrow the board.
        </span>
        <span style={{ fontSize: '14px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif' }}>
          1-24 of 50,000
        </span>
        <span style={{ padding: '4px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
          0 active
        </span>
      </div>

      {/* ── Job Cards (Drivetube style) ── */}
      <div style={{ display: 'grid', gap: '16px' }}>
        {[
          { title: 'Senior Full Stack Developer', company: 'TechCorp', location: 'San Francisco, CA', region: 'North America', experience: '5+ years', salary: '$150K - $200K', posted: 'just now' },
          { title: 'Frontend Engineer', company: 'StartupXYZ', location: 'Remote', region: 'Global', experience: '2-4 years', salary: '$120K - $160K', posted: '2 hours ago' },
          { title: 'Backend Developer', company: 'CloudScale', location: 'New York, NY', region: 'North America', experience: '3-5 years', salary: '$140K - $180K', posted: '5 hours ago' },
        ].map((job, index) => (
          <div
            key={index}
            className={index % 2 === 0 ? 'cv-card-purple' : 'cv-card-blue'}
            style={{ padding: '24px', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px' }}
          >
            {/* Top row: Title + just now badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif' }}>
                {job.title}
              </h3>
              <span style={{ padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                {job.posted}
              </span>
            </div>

            {/* Second row: Company + location */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: '#94A3B8', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
              <span>{job.company}</span>
              <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>·</span>
              <span>{job.location}</span>
            </div>

            {/* Third row: Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                🌍 {job.region}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                ⏱ {job.experience}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                💰 {job.salary}
              </span>
            </div>

            {/* Bottom row: Updated + buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '13px', fontFamily: 'Inter, sans-serif' }}>
                <span style={{ fontSize: '14px' }}>🕐</span>
                <span>Updated</span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }}>
                  <ExternalLink size={14} /> Apply
                </button>
                <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }}>
                  <Bookmark size={14} /> Save
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Pagination ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span style={{ fontSize: '15px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif' }}>
            Showing 1-24 of 50,000 jobs
          </span>
          <span style={{ fontSize: '14px', fontStyle: 'italic', color: '#94A3B8', marginLeft: '8px', fontFamily: 'Inter, sans-serif' }}>
            Page 1 of 2084
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }}>
            ← Prev
          </button>
          <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }}>
            Next →
          </button>
        </div>
      </div>
    </div>
  )
}
