import { useRef, useState } from 'react'
import { FileUp, Loader2, Sparkles, CheckCircle, FileText } from 'lucide-react'
import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'
import { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } from 'docx'
import { saveAs } from 'file-saver'
import { saveResumeForUser } from '../lib/storage'
import { useAuth } from '../contexts/AuthContext'

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`

const parsePdf = async (file: File) => {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const pages = await Promise.all(
    Array.from({ length: pdf.numPages }, async (_, i) => {
      const page = await pdf.getPage(i + 1)
      const content = await page.getTextContent()
      return content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
    })
  )
  return pages.join('\n')
}

const parseDocx = async (file: File) => (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value

function renderResumePreview(text: string) {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: #60A5FA; font-weight: 600;">$1</strong>')
    .replace(/---/g, '<hr style="border: 0.5px solid rgba(255,255,255,0.15); margin: 8px 0;">')
    .replace(/\n/g, '<br/>')
}

function downloadAsPDF(resumeText: string) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const lines = resumeText.split('\n')
  const htmlLines = lines.map((line, index) => {
    const trimmed = line.trim()

    if (trimmed === '') return '<div style="height:5px"></div>'

    const processed = trimmed
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')

    const isHeader = (
      trimmed === trimmed.toUpperCase() &&
      trimmed.length > 2 &&
      !trimmed.includes('|') &&
      !trimmed.includes('-') &&
      !trimmed.includes('•') &&
      trimmed.replace(/[^A-Z\s]/g, '').length > 3
    )

    if (index === 0) {
      return `<div style="text-align:center;font-size:15pt;font-weight:700;margin-bottom:4px;letter-spacing:0.05em;">${processed}</div>`
    }

    if (index === 1 && !trimmed.includes('|')) {
      return `<div style="text-align:center;font-size:11pt;font-weight:600;margin-bottom:4px;">${processed}</div>`
    }

    if (trimmed.includes('|') || trimmed.includes('•')) {
      return `<div style="text-align:center;font-size:10pt;margin-bottom:8px;">${processed}</div>`
    }

    if (isHeader) {
      return `<div style="font-weight:700;font-size:11pt;text-transform:uppercase;border-bottom:1.5px solid #000;margin-top:14px;margin-bottom:4px;padding-bottom:2px;letter-spacing:0.03em;">${processed}</div>`
    }

    if (trimmed.startsWith('-')) {
      const bulletText = processed.replace(/^-\s*/, '')
      return `<div style="display:flex;gap:6px;margin:3px 0;padding-left:12px;"><span style="flex-shrink:0;">-</span><span>${bulletText}</span></div>`
    }

    return `<div style="margin:2px 0;">${processed}</div>`
  })

  printWindow.document.write(`<!DOCTYPE html>
    <html>
    <head>
      <title></title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 11pt;
          color: #000000;
          background: #ffffff;
          padding: 0.5in;
          line-height: 1.5;
        }
        strong { font-weight:700; color:#000000; }
        @page {
          margin: 0.5in;
          size: letter portrait;
        }
        @media print {
          body { padding: 0; }
          @page { margin: 0.5in; }
        }
      </style>
    </head>
    <body>
      ${htmlLines.join('')}
    </body>
    </html>`)

  printWindow.document.close()
  setTimeout(() => {
    printWindow.focus()
    printWindow.print()
  }, 800)
}

async function downloadAsWord(resumeText: string) {
  const lines = resumeText.split('\n')
  const children: any[] = []

  function parseRuns(text: string, defaultBold = false) {
    const runs = []
    const parts = text.split(/\*\*(.*?)\*\*/g)
    parts.forEach((part, i) => {
      if (!part) return
      runs.push(new TextRun({
        text: part,
        bold: i % 2 === 1 || defaultBold,
        font: 'Times New Roman',
        size: 22,
        color: '000000',
      }))
    })
    if (runs.length === 0) runs.push(new TextRun({ text: '', font: 'Times New Roman', size: 22 }))
    return runs
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim()

    if (!trimmed) {
      children.push(new Paragraph({ text: '', spacing: { after: 60 } }))
      return
    }

    const isHeader = (
      trimmed === trimmed.toUpperCase() &&
      trimmed.length > 2 &&
      !trimmed.includes('|') &&
      !trimmed.includes('-') &&
      trimmed.replace(/[^A-Z\s]/g, '').length > 3
    )

    // Name — first line
    if (index === 0) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed, bold: true, font: 'Times New Roman', size: 30, color: '000000' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
      }))
      return
    }

    // Job title — second line
    if (index === 1 && !trimmed.includes('|')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed, bold: true, font: 'Times New Roman', size: 24, color: '000000' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
      }))
      return
    }

    // Contact line
    if (trimmed.includes('|') || trimmed.includes('•')) {
      children.push(new Paragraph({
        children: parseRuns(trimmed),
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
      }))
      return
    }

    // Section headers
    if (isHeader) {
      children.push(new Paragraph({
        children: [new TextRun({ text: trimmed, bold: true, font: 'Times New Roman', size: 22, allCaps: true, color: '000000' })],
        border: { bottom: { color: '000000', style: BorderStyle.SINGLE, size: 6 } },
        spacing: { before: 200, after: 80 },
      }))
      return
    }

    // Bullet points
    if (trimmed.startsWith('-')) {
      const bulletText = trimmed.replace(/^-\s*/, '')
      children.push(new Paragraph({
        children: parseRuns(bulletText),
        bullet: { level: 0 },
        spacing: { after: 40 },
        indent: { left: 360, hanging: 180 },
      }))
      return
    }

    // Regular line
    children.push(new Paragraph({
      children: parseRuns(trimmed),
      spacing: { after: 40 },
    }))
  })

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 720, bottom: 720, left: 720, right: 720 }
        }
      },
      children,
    }]
  })

  const blob = await Packer.toBlob(doc)
  saveAs(blob, 'Careervise_Resume.docx')
}

export default function ResumeBuilder() {
  const { user } = useAuth()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [resumeText, setResumeText] = useState('')
  const [fileName, setFileName] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [uploading, setUploading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generatedResume, setGeneratedResume] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const handleFile = async (file?: File) => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const lower = file.name.toLowerCase()
      if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) throw new Error('Please upload a PDF or DOCX file.')
      const text = lower.endsWith('.docx') ? await parseDocx(file) : await parsePdf(file)
      if (!text.trim()) throw new Error('No readable text was found in this resume.')
      setResumeText(text)
      setFileName(file.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const generateResume = async () => {
    if (!resumeText.trim()) {
      setError('Please upload a resume first.')
      return
    }
    if (!jobDescription.trim()) {
      setError('Please paste the job description.')
      return
    }

    setGenerating(true)
    setError('')
    try {
      const res = await fetch('/api/ai/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, jobDescription }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to generate resume')
      }

      const data = await res.json()
      setGeneratedResume(data.resume)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate resume')
    } finally {
      setGenerating(false)
    }
  }

  const saveResume = async () => {
    await saveResumeForUser(user?.id, {
      personal: generatedResume.split('\n\n')[0] || '',
      experience: generatedResume.split('EXPERIENCE')[1]?.split('EDUCATION')[0] || '',
      education: generatedResume.split('EDUCATION')[1]?.split('SKILLS')[0] || '',
      skills: generatedResume.split('SKILLS')[1] || '',
      updatedAt: new Date().toISOString(),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: generatedResume ? '1400px' : '900px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', marginBottom: '12px' }}>
          <FileText size={12} color="#10B981" />
          <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>Resume Builder</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>Build Your Resume</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Upload your resume and paste a job description to generate an ATS-optimized resume.</p>
      </div>

      {/* SECTION 1: Upload Zone */}
      <div className="cv-card" style={{ padding: '48px', textAlign: 'center', marginBottom: '24px', background: 'rgba(255, 255, 255, 0.02)', border: '2px dashed rgba(255, 255, 255, 0.08)' }}>
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => handleFile(e.target.files?.[0])}
          style={{ display: 'none' }}
        />
        {!fileName ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]) }}
            onClick={() => inputRef.current?.click()}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              {uploading ? <Loader2 size={36} color="#10B981" className="cv-spinner" /> : <FileUp size={36} color="#10B981" />}
            </div>
            <h3 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '20px', color: '#FFFFFF', marginBottom: '8px' }}>
              {uploading ? 'Parsing your resume...' : 'Upload your resume (PDF or DOCX)'}
            </h3>
            <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Drag and drop or click to upload</p>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
              <CheckCircle size={24} color="#10B981" />
              <span style={{ fontSize: '18px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>Resume uploaded ✓</span>
            </div>
            <p style={{ fontSize: '14px', color: '#94A3B8', marginBottom: '16px' }}>{fileName}</p>
            <button
              className="cv-btn-dark"
              onClick={() => { setFileName(''); setResumeText(''); inputRef.current?.click() }}
              style={{ padding: '10px 20px', fontSize: '14px' }}
            >
              Change resume
            </button>
          </div>
        )}
        {error && <div className="cv-alert-error" style={{ marginTop: '16px' }}>{error}</div>}
      </div>

      {/* SECTION 2: Job Description */}
      <div className="cv-card" style={{ padding: '24px 28px', marginBottom: '24px' }}>
        <label className="cv-label" style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 600, color: '#FFFFFF', marginBottom: '12px', display: 'block' }}>
          Job Description
        </label>
        <p className="cv-label" style={{ marginBottom: '8px', color: '#94A3B8' }}>Paste the job description you want to apply for</p>
        <textarea
          className="cv-input"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Copy and paste the full job description here..."
          style={{ minHeight: '200px', resize: 'vertical' }}
        />
      </div>

      {/* SECTION 3: Generate Button */}
      <button
        className="cv-btn-primary"
        onClick={generateResume}
        disabled={generating}
        style={{
          width: '100%',
          padding: '16px 28px',
          fontSize: '18px',
          background: '#185FA5',
          fontWeight: 600,
          fontFamily: 'Inter, sans-serif',
          marginBottom: '24px',
        }}
      >
        {generating ? <Loader2 size={20} className="cv-spinner" /> : <Sparkles size={20} />}
        {generating ? ' AI is optimizing your resume...' : ' Generate ATS-Optimized Resume'}
      </button>

      {error && !fileName && <div className="cv-alert-error" style={{ marginBottom: '24px' }}>{error}</div>}

      {/* SECTION 4: Generated Resume Preview */}
      {generatedResume && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Left: Original inputs */}
          <div>
            <div className="cv-card" style={{ padding: '24px 28px', marginBottom: '16px' }}>
              <h3 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px', color: '#FFFFFF', marginBottom: '12px' }}>Original Resume</h3>
              <div style={{ background: '#0C1220', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '16px', maxHeight: '400px', overflowY: 'auto' }}>
                <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', fontFamily: 'Inter, sans-serif', fontSize: '12px', lineHeight: 1.5, color: '#94A3B8', margin: 0 }}>
                  {resumeText.slice(0, 2000)}{resumeText.length > 2000 && '...'}
                </pre>
              </div>
            </div>
            <div className="cv-card" style={{ padding: '24px 28px' }}>
              <h3 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '16px', color: '#FFFFFF', marginBottom: '12px' }}>Job Description</h3>
              <div style={{ background: '#0C1220', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '16px', maxHeight: '400px', overflowY: 'auto' }}>
                <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', fontFamily: 'Inter, sans-serif', fontSize: '12px', lineHeight: 1.5, color: '#94A3B8', margin: 0 }}>
                  {jobDescription.slice(0, 2000)}{jobDescription.length > 2000 && '...'}
                </pre>
              </div>
            </div>
          </div>

          {/* Right: Generated Resume */}
          <div className="cv-card" style={{ padding: '24px', position: 'sticky', top: '20px', maxHeight: 'calc(100vh - 100px)', overflowY: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px', color: '#FFFFFF' }}>Generated Resume</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span style={{ padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', fontSize: '12px', color: '#10B981', fontWeight: 600 }}>
                  ATS Score: 95%+
                </span>
                <span style={{ padding: '4px 12px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', borderRadius: '20px', fontSize: '12px', color: '#185FA5', fontWeight: 600 }}>
                  Jake's Template
                </span>
              </div>
            </div>

            <div style={{ background: '#0C1220', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '20px', marginBottom: '16px', minHeight: '400px', maxHeight: '600px', overflowY: 'auto' }}>
              <div
                dangerouslySetInnerHTML={{ __html: renderResumePreview(generatedResume) }}
                style={{
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.7',
                  fontFamily: 'DM Sans, sans-serif',
                  fontSize: '14px',
                  color: '#F0F4F8'
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
              <button
                onClick={() => downloadAsPDF(generatedResume)}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#185FA5', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                📄 Download PDF
              </button>

              <button
                onClick={() => downloadAsWord(generatedResume)}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#1D4ED8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                📝 Download Word
              </button>

              <button
                onClick={() => navigator.clipboard.writeText(generatedResume.replace(/\*\*(.*?)\*\*/g, '$1'))}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: 'transparent', color: '#60A5FA', border: '1px solid #60A5FA', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                📋 Copy Text
              </button>

              <button
                onClick={saveResume}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#0FB87A', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                💾 Save & Use
              </button>

              <button
                onClick={() => setGeneratedResume('')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: 'transparent', color: '#94A3B8', border: '1px solid #94A3B8', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                ✕ Close
              </button>
            </div>

            <p style={{ fontSize: '11px', color: '#7B8FA6', marginTop: '6px' }}>
              💡 PDF tip: In print dialog → More settings → uncheck "Headers and footers" → Save as PDF
            </p>

            {saved && <div className="cv-alert-success" style={{ marginTop: '12px' }}>Resume saved successfully!</div>}
          </div>
        </div>
      )}
    </div>
  )
}
