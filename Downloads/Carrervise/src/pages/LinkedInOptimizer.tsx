import { useMemo, useState } from 'react'
import { CheckCircle, Link, Star } from 'lucide-react'
import { getProfile, saveProfile } from '../lib/storage'

export default function LinkedInOptimizer() {
  const profile = getProfile()
  const [headline, setHeadline] = useState(profile.linkedin_headline || '')
  const [about, setAbout] = useState(profile.linkedin_about || '')
  const [experience, setExperience] = useState(profile.linkedin_experience || '')
  const [skills, setSkills] = useState(profile.linkedin_skills || '')
  const [saved, setSaved] = useState(false)

  const score = useMemo(
    () => [headline, about, experience, skills, profile.linkedin_url].filter((v) => v && v.length > 20).length * 20,
    [headline, about, experience, skills, profile.linkedin_url]
  )

  const save = () => {
    saveProfile({ ...profile, linkedin_headline: headline, linkedin_about: about, linkedin_experience: experience, linkedin_skills: skills })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const checklist = [
    'Profile photo tips: clear face, neutral background, professional lighting',
    'Headline formula: [Title] | [Value proposition] | [Keywords]',
    'About section template: problem you solve, proof, target roles, call to action',
    'Experience section ATS tips: keywords, metrics, outcomes, tools',
    'Skills endorsements strategy: pin top 3 target-role skills',
    'Connection request templates: short, specific, no pitch',
    'How to get recruiter messages: keyword-rich headline and active weekly posts',
  ]

  const scoreColor = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#3B82F6'

  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: '1100px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', marginBottom: '12px' }}>
          <Link size={12} color="#10B981" />
          <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>Profile Optimizer</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>LinkedIn Optimizer</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Improve recruiter discovery and profile conversion.</p>
      </div>

      {/* Score card */}
      <div className="cv-card" style={{ padding: '24px 28px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: `${scoreColor}18`, border: `1px solid ${scoreColor}35`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Star size={20} color={scoreColor} />
            </div>
            <div>
              <div style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8' }}>LinkedIn Profile Score</div>
              <div style={{ fontSize: '13px', color: '#7B8FA6' }}>Fill all sections to reach 100/100</div>
            </div>
          </div>
          <span style={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: '28px', color: scoreColor }}>
            {score}<span style={{ fontSize: '16px', color: '#7B8FA6' }}>/100</span>
          </span>
        </div>
        <div className="cv-progress-track" style={{ marginTop: '16px', height: '6px' }}>
          <div className="cv-progress-fill" style={{ width: `${score}%`, background: `linear-gradient(90deg, ${scoreColor}, ${scoreColor}bb)` }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Checklist */}
        <div className="cv-card" style={{ padding: '24px 28px' }}>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '20px' }}>Optimization Checklist</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {checklist.map((item) => (
              <div key={item} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <CheckCircle size={16} color="#0FB87A" style={{ flexShrink: 0, marginTop: '2px' }} />
                <p style={{ fontSize: '13px', color: '#A0B0C4', lineHeight: 1.5 }}>{item}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Editor */}
        <div className="cv-card" style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8' }}>Edit Your Profile</h3>
          <div>
            <label className="cv-label">Headline</label>
            <input className="cv-input" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Software Engineer | React | Node.js | Open to Remote" />
          </div>
          <div>
            <label className="cv-label">About Section</label>
            <textarea className="cv-input" style={{ minHeight: '100px', resize: 'vertical' }} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Problem you solve, proof of impact, target roles, call to action..." />
          </div>
          <div>
            <label className="cv-label">Experience Section</label>
            <textarea className="cv-input" style={{ minHeight: '100px', resize: 'vertical' }} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="Role highlights with metrics and keywords..." />
          </div>
          <div>
            <label className="cv-label">Key Skills</label>
            <textarea className="cv-input" style={{ minHeight: '80px', resize: 'vertical' }} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="e.g. React, TypeScript, Node.js, System Design, SQL..." />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="cv-btn-primary" onClick={save} style={{ padding: '10px 24px' }}>
              Save Profile
            </button>
            {saved && <span className="cv-alert-success" style={{ padding: '8px 14px', fontSize: '13px' }}>Saved!</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
