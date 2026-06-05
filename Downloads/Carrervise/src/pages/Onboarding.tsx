import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileUp } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { saveResumeForUser, type Resume } from '../lib/storage'

const situations = ['Employed looking', 'Unemployed', 'Fresh graduate', 'Career change']
const years = ['0-1', '1-3', '3-5', '5-10', '10+']
const challenges = ['Getting interviews', 'ATS rejection', 'No response', 'Salary', 'Career change']
const readFile = (file: File) => new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || '')); reader.readAsText(file) })

export default function Onboarding() {
  const { user, profile, updateProfile } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [step, setStep] = useState(1)
  const [jobSituation, setJobSituation] = useState(profile.job_situation || '')
  const [targetRole, setTargetRole] = useState(profile.target_role || '')
  const [yearsExperience, setYearsExperience] = useState(profile.years_experience || '')
  const [biggestChallenge, setBiggestChallenge] = useState(profile.biggest_challenge || '')
  const [resumeName, setResumeName] = useState('')
  const upload = async (file?: File) => { if (!file) return; setResumeName(file.name); const text = await readFile(file); const resume: Resume = { personal: profile.full_name, experience: text.slice(0, 3000), education: '', skills: '', updatedAt: new Date().toISOString() }; await saveResumeForUser(user?.id, resume) }
  const finish = async () => { await updateProfile({ ...profile, job_situation: jobSituation, target_role: targetRole, years_experience: yearsExperience, biggest_challenge: biggestChallenge, onboarding_completed: true, search_started_at: profile.search_started_at || new Date().toISOString() }); navigate('/app') }
  return <div className="mx-auto max-w-3xl space-y-6"><div><p className="font-semibold text-primary">Step {step} of 5</p><h2 className="text-3xl font-black">Set up your personalized job search</h2><div className="mt-4 h-3 rounded-full bg-slate-200"><div className="h-3 rounded-full bg-primary" style={{ width: `${step * 20}%` }} /></div></div><div className="card p-6">{step === 1 && <div><h3 className="text-xl font-bold">What is your current job situation?</h3><div className="mt-4 grid gap-3 md:grid-cols-2">{situations.map((item) => <button key={item} className={`rounded-2xl border p-4 text-left font-bold ${jobSituation === item ? 'border-primary bg-primary-light text-primary' : 'border-slate-200'}`} onClick={() => setJobSituation(item)}>{item}</button>)}</div></div>}{step === 2 && <div><h3 className="text-xl font-bold">What is your target role?</h3><input className="input mt-4" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Frontend Developer" /></div>}{step === 3 && <div><h3 className="text-xl font-bold">Years of experience?</h3><div className="mt-4 grid gap-3 md:grid-cols-3">{years.map((item) => <button key={item} className={`rounded-2xl border p-4 font-bold ${yearsExperience === item ? 'border-primary bg-primary-light text-primary' : 'border-slate-200'}`} onClick={() => setYearsExperience(item)}>{item}</button>)}</div></div>}{step === 4 && <div><h3 className="text-xl font-bold">Upload your resume</h3><input ref={inputRef} type="file" className="hidden" accept=".pdf,.docx" onChange={(e) => upload(e.target.files?.[0])} /><button className="mt-4 flex w-full flex-col items-center rounded-3xl border-2 border-dashed border-primary bg-primary-light p-10 text-primary" onClick={() => inputRef.current?.click()}><FileUp size={34} /><span className="mt-3 font-black">Upload PDF/DOCX resume</span><small>{resumeName || 'Optional but recommended'}</small></button></div>}{step === 5 && <div><h3 className="text-xl font-bold">What is your biggest challenge?</h3><div className="mt-4 grid gap-3 md:grid-cols-2">{challenges.map((item) => <button key={item} className={`rounded-2xl border p-4 text-left font-bold ${biggestChallenge === item ? 'border-primary bg-primary-light text-primary' : 'border-slate-200'}`} onClick={() => setBiggestChallenge(item)}>{item}</button>)}</div></div>}<div className="mt-8 flex justify-between"><button className="btn-secondary" disabled={step === 1} onClick={() => setStep(step - 1)}>Back</button>{step < 5 ? <button className="btn-primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="btn-primary" onClick={finish}>Finish onboarding</button>}</div></div></div>
}
