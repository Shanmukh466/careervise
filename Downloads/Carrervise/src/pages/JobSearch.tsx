import { useEffect, useMemo, useState } from 'react'
import {
  Search, Loader2, Upload, MapPin, Briefcase, DollarSign, Globe,
  Clock, SlidersHorizontal, ExternalLink, Bookmark, Zap, Building2,
  ChevronLeft, ChevronRight, Check
} from 'lucide-react'
import { Link } from 'react-router-dom'
import SmartApplyModal from '../components/SmartApplyModal'
import {
  calculateMatch, extractSkills, postedAgo, sortJobs, mapApiJob,
  type CountryCode, type Job, type SortMode
} from '../lib/jobs'
import { getResume, saveApplicationForUser, resumeText } from '../lib/storage'
import { useAuth } from '../contexts/AuthContext'

type ApiJob = {
  id: string; title: string; company: string; location: string
  salary_min: number; salary_max: number; description: string
  url: string; posted_at: string; source: string; type?: string; tags?: string[]
}
type DateFilter = '1h' | '5h' | '24h' | '3d' | '7d' | '2w' | '30d'

const dateOptions: { label: string; value: DateFilter }[] = [
  { label: 'Last 1 hour', value: '1h' },
  { label: 'Last 5 hours', value: '5h' },
  { label: 'Last 24 hours', value: '24h' },
  { label: 'Last 3 days', value: '3d' },
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 2 weeks', value: '2w' },
  { label: 'Last 30 days', value: '30d' },
]

const apiDays = (v: DateFilter) =>
  v === '1h' ? '1h' : v === '5h' ? '5h' : v === '24h' ? '24h' : v === '3d' ? '3' : v === '7d' ? '7' : v === '2w' ? '14' : '30'

// Strip inline styles from HTML to make it display cleanly
const stripInlineStyles = (html: string) => {
  return html.replace(/style="[^"]*"/gi, '').replace(/style='[^']*'/gi, '')
}

// Extract skills from resume text
function extractSkillsFromResume(resumeText: string): string[] {
  if (!resumeText) return []
  const techSkills = [
    'java', 'python', 'javascript', 'typescript', 'react', 'angular', 'vue',
    'node.js', 'nodejs', 'spring', 'spring boot', 'hibernate', 'maven', 'gradle',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'git', 'github',
    'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'kafka',
    'rest', 'graphql', 'microservices', 'api', 'sql', 'nosql',
    'html', 'css', 'tailwind', 'bootstrap', 'sass',
    'agile', 'scrum', 'jira', 'ci/cd', 'devops',
    'machine learning', 'ai', 'tensorflow', 'pytorch',
    'c++', 'c#', '.net', 'php', 'ruby', 'scala', 'kotlin', 'swift',
    'linux', 'unix', 'bash', 'terraform', 'ansible',
    'jest', 'junit', 'selenium', 'cypress', 'testing',
    'figma', 'photoshop', 'sketch', 'ux', 'ui',
    'excel', 'tableau', 'power bi', 'data analysis',
    'communication', 'leadership', 'management', 'project management'
  ]
  const text = resumeText.toLowerCase()
  return techSkills.filter(skill => text.includes(skill.toLowerCase()))
}

// Calculate match score for a job based on user skills
function calculateMatchScore(job: Job, userSkills: string[]): number | null {
  if (!userSkills || userSkills.length === 0) return null

  const jobText = `${job.title} ${job.description}`.toLowerCase()

  const techSkills = [
    'java', 'python', 'javascript', 'typescript', 'react', 'angular', 'vue',
    'node.js', 'nodejs', 'spring', 'spring boot', 'hibernate', 'aws', 'azure',
    'gcp', 'docker', 'kubernetes', 'postgresql', 'mysql', 'mongodb', 'redis',
    'kafka', 'graphql', 'microservices', 'sql', 'nosql', 'git', 'ci/cd',
    'rest', 'api', 'html', 'css', 'tailwind', 'agile', 'scrum', 'devops',
    'machine learning', 'tensorflow', 'c++', 'c#', '.net', 'kotlin', 'swift',
    'elasticsearch', 'rabbitmq', 'jenkins', 'terraform'
  ]

  const jobRequiredSkills = techSkills.filter(skill =>
    jobText.includes(skill.toLowerCase())
  )

  if (jobRequiredSkills.length === 0) return 50

  const matched = jobRequiredSkills.filter(skill =>
    userSkills.includes(skill.toLowerCase())
  )

  const score = Math.round((matched.length / jobRequiredSkills.length) * 100)
  return Math.min(score, 99)
}

const formatSalary = (min?: number, max?: number) =>
  min && max ? `$${Math.round(min).toLocaleString()} – $${Math.round(max).toLocaleString()}` :
  min ? `$${Math.round(min).toLocaleString()}+` :
  max ? `Up to $${Math.round(max).toLocaleString()}` : 'Not listed'

const getFreshnessLabel = (postedAt: string) => {
  const diffH = (Date.now() - new Date(postedAt).getTime()) / 3600000
  if (diffH < 1) return { label: 'just now', fresh: true }
  if (diffH < 24) return { label: `${Math.round(diffH)}h ago`, fresh: true }
  if (diffH < 48) return { label: 'yesterday', fresh: false }
  return { label: `${Math.round(diffH / 24)}d ago`, fresh: false }
}

const ITEMS_PER_PAGE = 24

export default function JobSearch() {
  const { user } = useAuth()
  const [keyword, setKeyword] = useState('')
  const [country, setCountry] = useState<CountryCode>('us')
  const [dateFilter, setDateFilter] = useState<DateFilter>('30d')
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Job | null>(null)
  const [smartApplyJob, setSmartApplyJob] = useState<Job | null>(null)
  const [page, setPage] = useState(1)
  const [userSkills, setUserSkills] = useState<string[]>([])
  const resume = getResume()

  // Load user skills from resume on mount
  useEffect(() => {
    if (resume) {
      const text = resumeText(resume)
      const skills = extractSkillsFromResume(text)
      setUserSkills(skills)
    }
  }, [resume])

  // Cleanup function to ensure proper unmounting
  useEffect(() => {
    return () => {
      setSelected(null)
      setSmartApplyJob(null)
    }
  }, [])

  const loadJobs = async (kw = keyword, c = country, f = dateFilter) => {
    setLoading(true)
    setError('')
    try {
      const term = kw || ''
      if (!term.trim()) {
        setJobs([])
        setLoading(false)
        return
      }
      const cVal = c === 'remote' ? 'us' : c
      const res = await fetch(`/api/jobs/search?keyword=${encodeURIComponent(term)}&country=${cVal}&days=${apiDays(f)}&limit=200&t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      })
      if (!res.ok) {
        const errorText = await res.text()
        throw new Error(`Job search failed: ${res.status} - ${errorText}`)
      }
      const data: { jobs: ApiJob[] } = await res.json()
      const apiJobs = Array.isArray(data.jobs) ? data.jobs : []
      console.log('API response jobs count:', apiJobs.length)
      console.log('First job from API:', JSON.stringify(apiJobs[0], null, 2))
      const mapped = apiJobs.map((j) => mapApiJob(j))
      console.log('First mapped job:', JSON.stringify(mapped[0], null, 2))
      // Calculate match scores based on user skills
      const withScores = mapped.map(job => ({
        ...job,
        matchScore: calculateMatchScore(job, userSkills)
      }))
      setJobs(withScores) // Always replace, never append
      setPage(1)
    } catch (err) {
      console.error('Job search error:', err)
      setError(err instanceof Error ? err.message : 'Unable to load jobs.')
      setJobs([])
    } finally {
      setLoading(false)
    }
  }

  const refreshJobs = async () => {
    setJobs([]) // Clear all jobs first
    setLoading(true)
    if (keyword.trim()) {
      await loadJobs(keyword)
    } else {
      setJobs([])
      setLoading(false)
    }
  }

  useEffect(() => {
    // Don't auto-load on mount - let user search
  }, [])

  const sorted = useMemo(() => {
    let result = [...jobs]
    
    // If user has skills and sort mode is 'match', sort by match score descending
    if (sortMode === 'match' && userSkills.length > 0) {
      result.sort((a, b) => {
        const aScore = a.matchScore ?? 0
        const bScore = b.matchScore ?? 0
        return bScore - aScore
      })
    } else {
      result = sortJobs(jobs, sortMode)
    }
    
    return result
  }, [jobs, sortMode, userSkills])
  const totalPages = Math.max(1, Math.ceil(sorted.length / ITEMS_PER_PAGE))
  const visible = sorted.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const quickApply = async (job: Job) => {
    const url = job.apply_url || job.url
    console.log('Apply URL:', url)
    console.log('Job data:', JSON.stringify(job, null, 2))
    if (!url) {
      console.error('No URL found for job')
      return
    }
    window.open(url, '_blank')
    await saveApplicationForUser(user?.id, {
      id: job.id, title: job.title, company: job.company,
      status: 'Applied', matchScore: job.matchScore, date: new Date().toISOString()
    })
  }

  const MatchBadge = ({ score }: { score: number | null }) => {
    if (score === null) return null
    if (score >= 80) return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
        <Check size={12} /> Great Match
      </span>
    )
    if (score >= 50) return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px', fontSize: '12px', color: '#F59E0B', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
        Good Match
      </span>
    )
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'rgba(123, 143, 166, 0.15)', border: '1px solid rgba(123, 143, 166, 0.3)', borderRadius: '12px', fontSize: '12px', color: '#7B8FA6', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
        Weak Match
      </span>
    )
  }

  return (
    <div className="cv-page cv-fade-in">
      {/* ── Header Row ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '32px', marginBottom: '32px', flexWrap: 'wrap' }}>
        {/* Left: Title + Search */}
        <div style={{ flex: '1 1 400px', minWidth: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(24,95,165,0.12)', border: '1px solid rgba(24,95,165,0.25)', borderRadius: '20px', marginBottom: '12px' }}>
            <Zap size={12} color="#185FA5" />
            <span style={{ fontSize: '12px', color: '#185FA5', fontWeight: 600, fontFamily: 'Sora, sans-serif' }}>AI-Powered Job Board</span>
          </div>
          <h1 style={{ fontSize: '36px', fontWeight: 700, color: '#F0F4F8', marginBottom: '8px', lineHeight: 1.2 }}>
            Careervise Job Board
          </h1>
          <p style={{ fontSize: '14px', color: '#7B8FA6', marginBottom: '20px' }}>
            50,000+ verified roles · Updated every hour · Free to search
          </p>
          {/* Search bar */}
          <div style={{ position: 'relative', maxWidth: '580px' }}>
            <Search size={18} color="#7B8FA6" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              className="cv-input"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadJobs() }}
              placeholder="Search roles, skills, companies or keywords"
              style={{ paddingLeft: '46px', height: '52px', borderRadius: '14px', fontSize: '15px', border: '1px solid rgba(24,95,165,0.3) !important' }}
            />
          </div>
        </div>

        {/* Right: Stat card */}
        <div style={{ background: 'linear-gradient(135deg, #185FA5, #0d3d6e)', borderRadius: '16px', padding: '24px 28px', minWidth: '200px', flexShrink: 0 }}>
          <div style={{ fontSize: '12px', color: 'rgba(240,244,248,0.7)', marginBottom: '6px', fontFamily: 'DM Sans, sans-serif' }}>Total jobs</div>
          <div style={{ fontSize: '48px', fontWeight: 700, color: '#ffffff', lineHeight: 1, fontFamily: 'Sora, sans-serif' }}>50K+</div>
          <div style={{ fontSize: '12px', color: 'rgba(240,244,248,0.7)', marginTop: '4px' }}>verified roles indexed</div>
        </div>
      </div>

      {/* ── No resume prompt ── */}
      {!resume && (
        <div style={{ background: 'linear-gradient(135deg, rgba(24,95,165,0.2), rgba(13,61,110,0.3))', border: '1px solid rgba(24,95,165,0.4)', borderRadius: '16px', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '28px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '4px' }}>Upload your resume to unlock match scores</div>
            <p style={{ fontSize: '13px', color: '#7B8FA6' }}>AI-powered scoring ranks jobs by your callback potential.</p>
          </div>
          <Link to="/app/resume" className="cv-btn-primary" style={{ gap: '8px' }}>
            <Upload size={16} /> Upload Resume
          </Link>
        </div>
      )}

      {/* ── Refine Results ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SlidersHorizontal size={16} color="#185FA5" />
          <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '15px', color: '#F0F4F8' }}>Refine results</span>
        </div>
        <span style={{ fontSize: '13px', color: '#7B8FA6' }}>
          {loading ? 'Searching...' : `${sorted.length} matches across current scope`}
        </span>
      </div>

      {/* ── Filter Grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
        {[
          { label: 'Region', value: country.toUpperCase() },
          { label: 'Date Posted', value: dateOptions.find(d => d.value === dateFilter)?.label || 'Last 30 days' },
          { label: 'Sort By', value: sortMode === 'newest' ? 'Newest first' : sortMode === 'match' ? 'Match Score' : 'Salary' },
        ].map(({ label, value }) => (
          <div key={label} className="cv-card-flat" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#7B8FA6', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
              <div style={{ fontSize: '14px', color: '#F0F4F8', fontWeight: 500 }}>{value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Dropdowns Row ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <select
          className="cv-input"
          value={country}
          onChange={(e) => setCountry(e.target.value as CountryCode)}
          style={{ width: 'auto', padding: '8px 14px', fontSize: '13px', borderRadius: '20px' }}
        >
          <option value="us">🇺🇸 United States</option>
          <option value="gb">🇬🇧 United Kingdom</option>
          <option value="ca">🇨🇦 Canada</option>
          <option value="au">🇦🇺 Australia</option>
          <option value="remote">🌐 Remote</option>
        </select>
        <select
          className="cv-input"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as DateFilter)}
          style={{ width: 'auto', padding: '8px 14px', fontSize: '13px', borderRadius: '20px' }}
        >
          {dateOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select
          className="cv-input"
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
          style={{ width: 'auto', padding: '8px 14px', fontSize: '13px', borderRadius: '20px' }}
        >
          <option value="newest">Newest first</option>
          <option value="match">Match Score</option>
          <option value="salary">Salary</option>
        </select>
        <button className="cv-btn-primary" onClick={() => loadJobs()} disabled={loading} style={{ padding: '8px 20px', fontSize: '13px' }}>
          {loading ? <Loader2 size={15} className="cv-spinner" /> : <Search size={15} />}
          Search
        </button>
        <button className="cv-btn-dark" onClick={refreshJobs} disabled={loading} style={{ padding: '8px 16px', fontSize: '13px' }}>
          Refresh
        </button>
      </div>

      {/* ── Separator ── */}
      <div className="cv-separator" style={{ marginBottom: '20px' }} />

      {/* ── Status row ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#7B8FA6' }}>No active filters</span>
          {!loading && sorted.length > 0 && (
            <span className="cv-badge-blue">{sorted.length} jobs</span>
          )}
        </div>
        {!loading && sorted.length > 0 && (
          <span style={{ fontSize: '13px', color: '#7B8FA6' }}>
            Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, sorted.length)} of {sorted.length} jobs
          </span>
        )}
      </div>

      {/* ── Error ── */}
      {error && <div className="cv-alert-error" style={{ marginBottom: '20px' }}>{error}</div>}

      {/* ── Loading ── */}
      {loading && (
        <div className="cv-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '48px', color: '#185FA5' }}>
          <Loader2 size={24} className="cv-spinner" />
          <span style={{ fontFamily: 'Sora, sans-serif' }}>Loading jobs...</span>
        </div>
      )}

      {/* ── Job Cards Grid (Drivetube style) ── */}
      {!loading && (
        <div style={{ display: 'grid', gap: '16px', marginBottom: '32px' }}>
          {visible.map((job, index) => {
            const freshness = getFreshnessLabel(job.postedAt)
            return (
              <article
                key={job.id}
                className={index % 2 === 0 ? 'cv-card-purple' : 'cv-card-blue'}
                style={{ padding: '24px', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', cursor: 'pointer' }}
                onClick={() => setSelected(job)}
              >
                {/* Row 1: Title + just now badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', fontFamily: 'Inter, sans-serif', lineHeight: 1.3, flex: 1, minWidth: 0 }}>
                    {job.title}
                  </h3>
                  <span style={{ padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif', flexShrink: 0 }}>
                    {freshness.label}
                  </span>
                </div>

                {/* Row 2: Company + location */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: '#94A3B8', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Building2 size={14} /> {job.company}
                  </span>
                  <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>·</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={14} /> {job.location}
                  </span>
                </div>

                {/* Row 3: Pills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                    <Globe size={12} /> {job.source}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                    <Briefcase size={12} /> {job.type}
                  </span>
                  {job.salary !== 'Not listed' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 12px', background: '#111827', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', fontSize: '12px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>
                      <DollarSign size={12} /> {job.salary}
                    </span>
                  )}
                </div>

                {/* Row 4: Match score */}
                <div style={{ marginBottom: '14px' }}>
                  <MatchBadge score={job.matchScore} />
                </div>

                {/* Row 5: Updated + buttons */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '13px', fontFamily: 'Inter, sans-serif' }}>
                    <Clock size={14} />
                    <span>Updated {postedAgo(job.postedAt)}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                    <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => quickApply(job)}>
                      <ExternalLink size={14} /> Apply
                    </button>
                    <button className="cv-btn-dark" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => setSmartApplyJob(job)}>
                      <Zap size={14} /> Smart Apply
                    </button>
                    <button className="cv-btn-dark" style={{ padding: '8px 12px', fontSize: '13px' }}>
                      <Bookmark size={14} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && !visible.length && !error && (
        <div className="cv-card" style={{ padding: '48px', textAlign: 'center', color: '#7B8FA6' }}>
          <Search size={40} color="#1a2535" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '6px' }}>No jobs found</div>
          <div style={{ fontSize: '14px' }}>Try a different keyword or broaden your date filter.</div>
        </div>
      )}

      {/* ── Pagination ── */}
      {!loading && sorted.length > ITEMS_PER_PAGE && (
        <>
          <div className="cv-separator" style={{ marginBottom: '20px' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <span style={{ fontWeight: 600, color: '#F0F4F8', fontSize: '14px' }}>
                Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, sorted.length)} of {sorted.length} jobs
              </span>
              <span style={{ marginLeft: '12px', fontSize: '13px', color: '#7B8FA6' }}>
                Page {page} of {totalPages}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="cv-btn-dark"
                disabled={page === 1}
                onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button
                className="cv-btn-dark"
                disabled={page === totalPages}
                onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── Job Detail Modal ── */}
      {selected && (
        <div className="cv-modal-overlay" onClick={() => setSelected(null)}>
          <div className="cv-modal" style={{ maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '28px 32px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', marginBottom: '20px' }}>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '22px', color: '#F0F4F8', marginBottom: '6px' }}>{selected.title}</h2>
                  <p style={{ fontSize: '14px', color: '#7B8FA6' }}>{selected.company} · {selected.location}</p>
                </div>
                <button className="cv-btn-dark" style={{ padding: '8px 12px', fontSize: '13px' }} onClick={() => setSelected(null)}>✕</button>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
                <span className="cv-pill"><Globe size={12} /> {selected.source}</span>
                <span className="cv-pill">{selected.salary}</span>
                <span className="cv-pill">{selected.type}</span>
                <span className="cv-pill"><Clock size={12} /> {postedAgo(selected.postedAt)}</span>
              </div>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '12px' }}>Job Description</h3>
                <div 
                  style={{ 
                    fontSize: '14px', 
                    color: '#A0B0C4', 
                    lineHeight: 1.7, 
                    background: 'rgba(24,95,165,0.05)',
                    padding: '16px',
                    borderRadius: '8px',
                    border: '1px solid rgba(24,95,165,0.1)'
                  }}
                  dangerouslySetInnerHTML={{ __html: stripInlineStyles(selected.description || 'No description available') }}
                />
              </div>
              {selected.skills.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '12px' }}>Required Skills</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {selected.skills.map((s) => (
                      <span key={s} className="cv-pill">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '16px', borderTop: '1px solid rgba(24,95,165,0.15)' }}>
                <button className="cv-btn-primary" onClick={() => quickApply(selected)}>
                  <ExternalLink size={16} /> Quick Apply
                </button>
                <button className="cv-btn-primary" onClick={() => { setSmartApplyJob(selected); setSelected(null) }}>
                  <Zap size={16} /> Smart Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {smartApplyJob && <SmartApplyModal job={smartApplyJob} onClose={() => setSmartApplyJob(null)} />}
    </div>
  )
}
