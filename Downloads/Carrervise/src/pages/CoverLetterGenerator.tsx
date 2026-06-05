import { useEffect, useState } from 'react'
import { Copy, Loader2, Wand2, Mail, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getResume, loadResumeForUser, resumeText, type Resume } from '../lib/storage'
import { useAuth } from '../contexts/AuthContext'

export default function CoverLetterGenerator() {
  const { user } = useAuth()
  const [resume, setResume] = useState<Resume | null>(getResume())
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [description, setDescription] = useState('')
  const [letter, setLetter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => { loadResumeForUser(user?.id).then(setResume) }, [user?.id])

  const generate = async () => {
    if (!resume) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: resumeText(resume), jobTitle: title, company, jobDescription: description }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Add Anthropic API key in Settings')
      setLetter(data.coverLetter || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Add Anthropic API key in Settings')
    } finally {
      setLoading(false)
    }
  }

  const downloadPDF = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`<!DOCTYPE html>
      <html>
      <head>
        <title>Cover Letter</title>
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body {
            font-family: 'Times New Roman', Times, serif;
            font-size: 12pt;
            color: #000000;
            background: #ffffff;
            padding: 1in;
            line-height: 1.6;
            max-width: 8.5in;
          }
          @page {
            margin: 1in;
            size: letter portrait;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div style="white-space: pre-wrap; word-wrap: break-word;">${letter}</div>
      </body>
      </html>`)
    printWindow.document.close()
    setTimeout(() => {
      printWindow.focus()
      printWindow.print()
    }, 800)
  }

  const wordCount = letter.trim().split(/\s+/).filter(w => w.length > 0).length

  const copyLetter = () => {
    navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!resume) {
    return (
      <div className="cv-page cv-fade-in" style={{ maxWidth: '600px' }}>
        <div className="cv-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Mail size={24} color="#10B981" />
          </div>
          <h2 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '20px', color: '#FFFFFF', marginBottom: '8px' }}>Build your resume first</h2>
          <p style={{ fontSize: '14px', color: '#94A3B8', marginBottom: '20px', fontFamily: 'Inter, sans-serif' }}>We need your resume to generate a personalized cover letter.</p>
          <Link to="/app/resume" className="cv-btn-primary" style={{ background: '#10B981' }}>Go to Resume Builder</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: '900px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', marginBottom: '12px' }}>
          <Mail size={12} color="#10B981" />
          <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>AI-Powered</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>Cover Letter Generator</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Generate a tailored cover letter in seconds using your resume.</p>
      </div>

      {/* Input form */}
      <div className="cv-card" style={{ padding: '28px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label className="cv-label" style={{ color: '#94A3B8' }}>Job Title</label>
            <input
              className="cv-input"
              placeholder="e.g. Senior Software Engineer"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="cv-label" style={{ color: '#94A3B8' }}>Company Name</label>
            <input
              className="cv-input"
              placeholder="e.g. Stripe"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
          <div>
            <label className="cv-label" style={{ color: '#94A3B8' }}>Job Description (paste here)</label>
            <textarea
              className="cv-input"
              placeholder="Paste the job description for the most tailored result..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ minHeight: '160px', resize: 'vertical' }}
            />
          </div>
          <div>
            <label className="cv-label" style={{ color: '#94A3B8' }}>Resume Source</label>
            <select className="cv-input">
              <option>Saved resume (from Resume Builder)</option>
            </select>
          </div>
          <button
            className="cv-btn-primary"
            onClick={generate}
            disabled={loading}
            style={{ padding: '12px 28px', fontSize: '15px', width: 'fit-content', background: '#10B981' }}
          >
            {loading ? <Loader2 size={16} className="cv-spinner" /> : <Wand2 size={16} />}
            {loading ? 'Generating...' : 'Generate Cover Letter'}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="cv-alert-info" style={{ marginBottom: '16px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.25)', color: '#F59E0B' }}>
          {error} <Link style={{ color: '#F59E0B', fontWeight: 600 }} to="/app/settings">Open Settings →</Link>
        </div>
      )}

      {/* Output */}
      {letter && (
        <div className="cv-card" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px', color: '#FFFFFF' }}>Generated Cover Letter</h3>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ padding: '4px 12px', background: wordCount > 300 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)', border: wordCount > 300 ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', fontSize: '12px', color: wordCount > 300 ? '#F59E0B' : '#10B981', fontWeight: 600 }}>
                {wordCount} words
              </span>
            </div>
          </div>
          <textarea
            className="cv-input"
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            style={{ minHeight: '320px', resize: 'vertical', fontFamily: 'Inter, sans-serif', lineHeight: 1.7 }}
          />
          <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
            <button className="cv-btn-dark" onClick={copyLetter} style={{ padding: '12px 20px', fontSize: '14px', flex: 1 }}>
              <Copy size={16} /> {copied ? 'Copied!' : 'Copy to clipboard'}
            </button>
            <button className="cv-btn-primary" onClick={downloadPDF} style={{ padding: '12px 20px', fontSize: '14px', flex: 1, background: '#0C1220', border: '1px solid rgba(24, 95, 165, 0.3)' }}>
              <Download size={16} /> Download as PDF
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
