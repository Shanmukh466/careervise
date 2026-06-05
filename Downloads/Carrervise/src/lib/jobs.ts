import type { Resume } from './storage'

export type CountryCode = 'us' | 'gb' | 'ca' | 'au' | 'remote'
export type SortMode = 'newest' | 'match' | 'salary'
export type Job = { id: string; title: string; company: string; location: string; type: string; salary: string; salaryMin: number; url: string; apply_url?: string; description: string; postedAt: string; source: string; skills: string[]; tags: string[]; matchScore: number | null }
export type JobFetchResult = { jobs: Job[]; errors: string[]; expandedToDays: 14 | 30 }
type RawApiJob = { id: string | number; title: string; company: string; location: string; salary_min: number; salary_max: number; description: string; url: string; posted_at: string; source: string; type?: string; tags?: string[] }

const skillBank = [
  'java', 'python', 'javascript', 'typescript', 'react', 'angular', 'vue', 'node', 'node.js', 'nodejs', 'express', 'spring boot', 'spring', 'hibernate', 'maven', 'gradle',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'k8s', 'mysql', 'postgresql', 'postgres', 'mongodb', 'sql', 'nosql', 'redis', 'elasticsearch', 'kafka', 'rabbitmq',
  'graphql', 'rest api', 'api', 'html', 'css', 'tailwind', 'bootstrap', 'sass', 'scss', 'next.js', 'nextjs', 'nuxt', 'gatsby',
  'git', 'github', 'gitlab', 'bitbucket', 'linux', 'unix', 'bash', 'shell', 'terraform', 'ansible', 'chef', 'puppet',
  'jenkins', 'ci/cd', 'cicd', 'circleci', 'travisci', 'github actions', 'selenium', 'cypress', 'jest', 'junit', 'mocha', 'chai', 'testing',
  'figma', 'sketch', 'adobe xd', 'photoshop', 'ux', 'ui', 'product design', 'supabase', 'firebase', 'mongodb atlas',
  'salesforce', 'salesforce admin', 'apex', 'visualforce', 'excel', 'tableau', 'power bi', 'data analysis', 'analytics',
  'machine learning', 'ml', 'ai', 'artificial intelligence', 'deep learning', 'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'pandas', 'numpy',
  'c++', 'c#', '.net', 'csharp', 'php', 'ruby', 'ruby on rails', 'rails', 'scala', 'kotlin', 'swift', 'objective-c', 'go', 'golang', 'rust',
  'microservices', 'microservice', 'serverless', 'lambda', 'functions', 'cloud functions',
  'agile', 'scrum', 'kanban', 'jira', 'confluence', 'trello', 'project management', 'pmp',
  'communication', 'leadership', 'management', 'team management', 'mentoring', 'coaching',
  'security', 'cybersecurity', 'penetration testing', 'network security', 'oauth', 'jwt', 'authentication', 'authorization',
  'mobile', 'ios', 'android', 'react native', 'flutter', 'ionic', 'xamarin', 'swiftui', 'jetpack compose',
  'devops', 'sre', 'site reliability', 'monitoring', 'logging', 'observability', 'prometheus', 'grafana', 'datadog', 'splunk',
  'web development', 'frontend', 'backend', 'fullstack', 'full-stack', 'full stack', 'software engineer', 'software engineering',
  'data engineering', 'data science', 'data warehouse', 'etl', 'pipeline', 'airflow', 'dbt',
  'blockchain', 'web3', 'ethereum', 'smart contracts', 'solidity',
  'embedded', 'iot', 'arduino', 'raspberry pi', 'firmware',
  'game development', 'unity', 'unreal engine', 'godot',
  'cms', 'wordpress', 'drupal', 'contentful', 'strapi',
  'design patterns', 'architecture', 'system design', 'distributed systems',
  'version control', 'code review', 'pair programming', 'tdd', 'bdd', 'unit testing', 'integration testing'
]
const clean = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
export const daysOld = (date: string) => (Date.now() - new Date(date).getTime()) / 86400000
const isWithinDays = (date: string, days: number) => Number.isFinite(daysOld(date)) && daysOld(date) <= days && daysOld(date) >= 0
export const postedAgo = (date: string) => { const h = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 3600000)); return h < 24 ? `${h} hours ago` : `${Math.floor(h / 24)} days ago` }
export const freshnessColor = (date: string) => daysOld(date) < 1 ? 'bg-emerald-500' : daysOld(date) <= 7 ? 'bg-yellow-400' : 'bg-slate-400'
export const extractSkills = (text: string) => skillBank.filter((skill) => text.toLowerCase().includes(skill))

export const calculateMatch = (job: Pick<Job, 'skills' | 'description' | 'title'>, resume: Resume | null): number | null => {
  if (!resume) return null
  const resumeText = `${resume.personal} ${resume.experience} ${resume.education} ${resume.skills}`.toLowerCase()
  const skills = job.skills.length ? job.skills : extractSkills(`${job.title} ${job.description}`)
  if (!skills.length) return null
  const matched = skills.filter((skill) => resumeText.includes(skill.toLowerCase())).length
  return Math.min(100, Math.round((matched / skills.length) * 100))
}

const checkedJson = async (response: Response) => {
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
  return response.json()
}

const formatSalary = (min?: unknown, max?: unknown) => {
  const low = Number(min || 0)
  const high = Number(max || 0)
  if (low && high) return `$${Math.round(low).toLocaleString()} - $${Math.round(high).toLocaleString()}`
  if (low) return `$${Math.round(low).toLocaleString()}+`
  if (high) return `Up to $${Math.round(high).toLocaleString()}`
  return 'Not listed'
}

export const mapApiJob = (job: RawApiJob | any): Job => {
  const description = clean(job.description || '')
  const tags = job.tags || []
  const skills = extractSkills(`${job.title} ${description} ${tags.join(' ')}`)
  
  // Handle both database response and old API response
  const applyUrl = job.apply_url || job.url || '';
  
  console.log('mapApiJob - input job.apply_url:', job.apply_url);
  console.log('mapApiJob - input job.url:', job.url);
  console.log('mapApiJob - final applyUrl:', applyUrl);
  
  return {
    id: String(job.id),
    title: job.title || 'Untitled role',
    company: job.company || 'Unknown company',
    location: job.location || 'Remote',
    type: job.type || job.job_type || (job.source === 'Remotive' ? 'Remote' : 'Full time'),
    salary: formatSalary(job.salary_min, job.salary_max),
    salaryMin: Number(job.salary_min || 0),
    url: applyUrl,
    apply_url: applyUrl,
    description,
    postedAt: job.posted_at || new Date().toISOString(),
    source: job.source,
    skills,
    tags,
    matchScore: 0,
  }
}

const backendAdzunaJobs = async (country: Exclude<CountryCode, 'remote'>, keyword: string, location: string, days: 14 | 30) => {
  const params = new URLSearchParams({ keyword: keyword || 'software engineer', location, country, days: String(days) })
  const data = await fetch(`/api/jobs/search?${params.toString()}`).then(checkedJson)
  return (data.jobs || []).map(mapApiJob)
}

const backendRemotiveJobs = async (keyword: string) => {
  const params = new URLSearchParams({ keyword: keyword || 'software' })
  const data = await fetch(`/api/jobs/remotive?${params.toString()}`).then(checkedJson)
  return (data.jobs || []).map(mapApiJob)
}

export const jobMatchesKeyword = (job: Job, keyword: string) => {
  const query = keyword.trim().toLowerCase()
  if (!query) return true
  return `${job.title} ${job.company} ${job.description} ${job.tags.join(' ')}`.toLowerCase().includes(query)
}

export const sortJobs = (jobs: Job[], sortMode: SortMode) => [...jobs].sort((a, b) => {
  if (sortMode === 'match') {
    if (a.matchScore === null && b.matchScore === null) return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
    if (a.matchScore === null) return 1
    if (b.matchScore === null) return -1
    return b.matchScore - a.matchScore || new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
  }
  if (sortMode === 'salary') return b.salaryMin - a.salaryMin || new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
  return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
})

export async function fetchJobs(keyword: string, location: string, country: CountryCode, resume: Resume | null): Promise<JobFetchResult> {
  const countries: Exclude<CountryCode, 'remote'>[] = country === 'remote' ? ['us', 'gb', 'ca', 'au'] : [country]
  const fetchForDays = async (days: 14 | 30) => {
    const requests: [string, Promise<Job[]>][] = [
      ...countries.map((code) => [`Adzuna ${code.toUpperCase()}`, backendAdzunaJobs(code, keyword, location, days)] as [string, Promise<Job[]>]),
      ['Remotive', backendRemotiveJobs(keyword)],
    ]
    const settled = await Promise.allSettled(requests.map(([, request]) => request))
    const errors = settled.flatMap((item, index) => item.status === 'rejected' ? [`${requests[index][0]} failed: ${item.reason instanceof Error ? item.reason.message : String(item.reason)}`] : [])
    const rawJobs = settled.flatMap((item) => item.status === 'fulfilled' ? item.value : [])
    return { rawJobs, errors }
  }
  const first = await fetchForDays(14)
  const second = first.rawJobs.filter((job) => isWithinDays(job.postedAt, 14)).length < 10 ? await fetchForDays(30) : first
  const expandedToDays: 14 | 30 = second === first ? 14 : 30
  const unique = Array.from(new Map(second.rawJobs.filter((job) => job.url && job.title).map((job) => [`${job.title.toLowerCase()}-${job.company.toLowerCase()}`, job])).values())
  const recentJobs = unique.filter((job) => isWithinDays(job.postedAt, expandedToDays))
  const jobs = recentJobs.map((job) => ({ ...job, matchScore: calculateMatch(job, resume) }))
  return { jobs: sortJobs(jobs, resume ? 'match' : 'newest'), errors: second.errors, expandedToDays }
}
