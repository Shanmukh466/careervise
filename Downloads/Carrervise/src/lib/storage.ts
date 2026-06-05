import { supabase } from './supabase'

export type Profile = { full_name: string; email: string; phone: string; location: string; linkedin_url: string; portfolio_url: string; anthropic_api_key?: string; onboarding_completed?: boolean; job_situation?: string; target_role?: string; years_experience?: string; biggest_challenge?: string; search_started_at?: string; linkedin_headline?: string; linkedin_about?: string; linkedin_experience?: string; linkedin_skills?: string }
export type Resume = { personal: string; experience: string; education: string; skills: string; updatedAt: string }
export type Application = { id: string; title: string; company: string; status: 'Applied' | 'Interview' | 'Offer' | 'Rejected'; matchScore: number | null; date: string }

const read = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || '') as T } catch { return fallback }
}
export const getProfile = () => read<Profile>('careervise_profile', { full_name: '', email: '', phone: '', location: '', linkedin_url: '', portfolio_url: '' })
export const saveProfile = (profile: Profile) => localStorage.setItem('careervise_profile', JSON.stringify(profile))
export const getResume = () => read<Resume | null>('careervise_resume', null)
export const saveResume = (resume: Resume) => localStorage.setItem('careervise_resume', JSON.stringify(resume))
export const getApplications = () => read<Application[]>('careervise_applications', [])
export const saveApplications = (apps: Application[]) => localStorage.setItem('careervise_applications', JSON.stringify(apps))
export const addApplication = (app: Application) => saveApplications([app, ...getApplications().filter((item) => item.id !== app.id)])
export const resumeText = (resume: Resume | null) => resume ? `${resume.personal}\n\n${resume.experience}\n\n${resume.education}\n\n${resume.skills}` : ''
export const saveResumeForUser = async (userId: string | undefined, resume: Resume) => {
  saveResume(resume)
  if (!userId) return
  const { error } = await supabase.from('resumes').upsert({ user_id: userId, title: 'Primary Resume', content: resumeText(resume), data: resume, updated_at: new Date().toISOString() })
  if (error) console.error('Failed to save resume to Supabase:', error.message)
}
export const loadResumeForUser = async (userId: string | undefined) => {
  if (!userId) return getResume()
  const { data, error } = await supabase.from('resumes').select('data, content').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (error) console.error('Failed to load resume from Supabase:', error.message)
  const remote = data?.data as Resume | null | undefined
  if (remote) { saveResume(remote); return remote }
  return getResume()
}
export const saveApplicationForUser = async (userId: string | undefined, app: Application) => {
  addApplication(app)
  if (!userId) return
  const { error } = await supabase.from('applications').insert({ user_id: userId, title: app.title, company: app.company, status: app.status, match_score: app.matchScore, applied_at: app.date })
  if (error) console.error('Failed to save application to Supabase:', error.message)
}
export const loadApplicationsForUser = async (userId: string | undefined) => {
  if (!userId) return getApplications()
  const { data, error } = await supabase.from('applications').select('*').eq('user_id', userId).order('applied_at', { ascending: false })
  if (error) { console.error('Failed to load applications from Supabase:', error.message); return getApplications() }
  const apps = (data || []).map((row) => ({ id: String(row.id), title: row.title, company: row.company, status: row.status, matchScore: row.match_score || 0, date: row.applied_at || row.created_at || new Date().toISOString() })) as Application[]
  saveApplications(apps)
  return apps
}
