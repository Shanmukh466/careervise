import { getResume, resumeText } from '../lib/storage'
import { MessageSquare, ChevronRight } from 'lucide-react'

const questions = [
  'Tell me about yourself.',
  'Why are you interested in this role?',
  'Describe a challenging project you worked on.',
  'Tell me about a time you handled conflict on a team.',
  'What are your salary expectations?',
]

const templates = [
  {
    title: 'STAR Method',
    content: 'Situation → Task → Action → Result. Keep each answer under 90 seconds and quantify the result wherever possible.',
  },
  {
    title: 'Questions to Ask',
    content: 'What does success look like in 90 days? What problem is most urgent for this hire? How does the team measure performance?',
  },
  {
    title: 'Salary Negotiation',
    content: 'Based on market data and my experience, I am targeting a range of $X–$Y. Is there flexibility in that range?',
  },
  {
    title: 'Follow-Up Email',
    content: 'Thank you for your time today. I\'m excited about the role because [specific reason]. I\'m confident I can help with [team priority].',
  },
]

export default function InterviewPrep() {
  const resume = getResume()
  const context = resumeText(resume).split(/\s+/).slice(0, 18).join(' ')

  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: '1100px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', marginBottom: '12px' }}>
          <MessageSquare size={12} color="#10B981" />
          <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>Interview Prep</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>Interview Preparation</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Practice answers, salary scripts, and follow-up templates.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Questions */}
        <div className="cv-card" style={{ padding: '24px 28px' }}>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8', marginBottom: '20px' }}>
            Common Questions + Resume-Based Answer Starters
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {questions.map((q, i) => (
              <div
                key={q}
                style={{ background: 'rgba(24,95,165,0.06)', border: '1px solid rgba(24,95,165,0.15)', borderRadius: '12px', padding: '16px' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(24,95,165,0.2)', fontSize: '11px', fontWeight: 700, color: '#185FA5', flexShrink: 0 }}>
                    {i + 1}
                  </span>
                  <p style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '14px', color: '#F0F4F8' }}>{q}</p>
                </div>
                <p style={{ fontSize: '12px', color: '#7B8FA6', lineHeight: 1.6, paddingLeft: '32px' }}>
                  <span style={{ color: '#0FB87A', fontWeight: 600 }}>Starter: </span>
                  Based on my background in {context || 'relevant projects and measurable outcomes'}, I would frame this using a concise story and a clear, quantified result.
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Templates */}
        <div className="cv-card" style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '16px', color: '#F0F4F8' }}>Scripts & Templates</h3>
          {templates.map(({ title, content }) => (
            <div key={title} style={{ background: '#0C1220', border: '1px solid rgba(24,95,165,0.15)', borderRadius: '12px', padding: '16px', display: 'flex', gap: '12px' }}>
              <ChevronRight size={16} color="#185FA5" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '14px', color: '#F0F4F8', marginBottom: '6px' }}>{title}</h4>
                <p style={{ fontSize: '13px', color: '#7B8FA6', lineHeight: 1.6 }}>{content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
