import { Briefcase, FileSearch, FileText, Home, LayoutDashboard, Link, Mail, MessageSquare, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/resume', label: 'Resume Builder', icon: FileText },
  { to: '/app/jobs', label: 'Job Search', icon: Briefcase },
  { to: '/app/tracker', label: 'Tracker', icon: Briefcase },
  { to: '/app/cover-letter', label: 'Cover Letter', icon: Mail },
  { to: '/app/linkedin', label: 'LinkedIn', icon: Link },
  { to: '/app/interview', label: 'Interview Prep', icon: MessageSquare },
  { to: '/app/resume-score', label: 'Resume Score', icon: FileSearch },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  return <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 bg-slate-950 p-6 text-white lg:block"><NavLink to="/" className="mb-10 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary"><Home size={22} /></span><span><strong className="block text-xl">Careervise</strong><small className="text-slate-400">Apply smarter. Land faster.</small></span></NavLink><nav className="space-y-2">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 transition ${isActive ? 'bg-primary text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'}`}><Icon size={20} />{label}</NavLink>)}</nav></aside>
}
