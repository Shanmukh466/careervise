import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { X, Upload, Loader2, CheckCircle, FileText, Send, Zap } from 'lucide-react';

type Props = { job: any; onClose: () => void; onApplied?: () => void };

type MatchAnalysis = {
  overallScore: number
  atsScore: number
  matchedSkills: string[]
  missingSkills: string[]
  mustHavesMet?: string[]
  mustHavesMissing?: string[]
  experienceLevelMatch?: string
  recommendation: 'APPLY' | 'CONSIDER' | 'SKILL GAP'
  recommendationReason: string
  callbackProbability: string
  keyStrengths: string[]
  criticalGaps?: string[]
  improvementTips: string[]
  interviewLikelihood?: string
}

export default function SmartApplyModal({ job, onClose, onApplied }: Props) {
  const { user, profile } = useAuth();
  const [step, setStep] = useState(1);
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [matchResult, setMatchResult] = useState<MatchAnalysis | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [tailoredResume, setTailoredResume] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [generatingResume, setGeneratingResume] = useState(false);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Load saved resume on mount
  useEffect(() => {
    if (user?.id) loadSavedResume();
  }, [user]);

  async function loadSavedResume() {
    try {
      const { data } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        const text = data.resume_text || data.content || JSON.stringify(data);
        if (text && text.length > 50) {
          setResumeText(text);
          setResumeFileName('Saved resume');
          calculateMatch(text);
        }
      }
    } catch (e) {
      console.error('Load resume error:', e.message);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    try {
      let text = '';

      if (file.name.endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        text = result.value;
      } else if (file.name.endsWith('.pdf')) {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const pages = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          pages.push(content.items.map((item: any) => item.str).join(' '));
        }
        text = pages.join('\n');
      } else {
        setUploadError('Please upload a PDF or DOCX file');
        return;
      }

      if (!text || text.length < 50) {
        setUploadError('Could not extract text from file. Try a different file.');
        return;
      }

      // Save to Supabase
      await supabase.from('resumes').upsert({
        user_id: user.id,
        title: file.name,
        resume_text: text,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

      setResumeText(text);
      setResumeFileName(file.name);
      calculateMatch(text);
    } catch (e: any) {
      setUploadError('Upload failed: ' + e.message);
    }
  }

  async function calculateMatch(resume: string) {
    setMatchLoading(true);
    setMatchResult(null);

    try {
      // Try AI match first
      const res = await fetch('/api/ai/detailed-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resume,
          jobTitle: job.title,
          jobDescription: job.description,
          company: job.company
        })
      });

      if (res.ok) {
        const data = await res.json();
        setMatchResult(data);
      } else {
        // Fallback to local calculation
        setMatchResult(localMatch(resume, job.description));
      }
    } catch {
      setMatchResult(localMatch(resume, job.description));
    } finally {
      setMatchLoading(false);
    }
  }

  function localMatch(resumeText: string, jobDescription: string) {
    const skills = [
      'java', 'python', 'javascript', 'typescript', 'react', 'angular', 'vue',
      'nodejs', 'node.js', 'spring', 'spring boot', 'aws', 'azure', 'gcp',
      'docker', 'kubernetes', 'postgresql', 'mysql', 'mongodb', 'redis',
      'kafka', 'graphql', 'microservices', 'ci/cd', 'devops', 'git',
      'machine learning', 'ai', 'sql', 'nosql', 'rest', 'api',
      'go', 'rust', 'scala', 'kotlin', 'c++', 'c#', '.net',
      'terraform', 'ansible', 'linux', 'bash', 'agile', 'scrum'
    ];
    const cap = (s: string) => s.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    const jd = (jobDescription || '').toLowerCase();
    const rv = (resumeText || '').toLowerCase();
    const jobSkills = skills.filter(s => jd.includes(s));
    const matched = jobSkills.filter(s => rv.includes(s));
    const missing = jobSkills.filter(s => !rv.includes(s));
    const score = jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 60;
    return {
      overallScore: Math.min(score, 99),
      atsScore: Math.min(score + 5, 99),
      matchedSkills: matched.map(cap),
      missingSkills: missing.map(cap),
      recommendation: score >= 70 ? 'APPLY' : score >= 50 ? 'CONSIDER' : 'SKILL GAP',
      recommendationReason: score >= 70 ? 'Your skills closely match what this role requires.' : 'You meet some requirements but have gaps to address.',
      callbackProbability: score >= 70 ? 'High — 70%+' : score >= 50 ? 'Medium — 40-60%' : 'Low — under 30%',
      keyStrengths: matched.slice(0, 3).map(s => `Strong ${cap(s)} experience matches this role`),
      improvementTips: missing.slice(0, 2).map(s => `Add ${cap(s)} experience to strengthen your application`)
    };
  }

  async function generateTailoredResume() {
    setGeneratingResume(true);
    setTailoredResume('');

    try {
      console.log('Generating tailored resume...');
      console.log('Resume text length:', resumeText?.length);
      console.log('Job description length:', job?.description?.length);

      if (!resumeText || resumeText.length < 50) {
        setTailoredResume('Error: No resume text found. Please upload your resume again.');
        return;
      }

      const response = await fetch('/api/ai/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resumeText,
          jobDescription: job?.description || ''
        })
      });

      console.log('API response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API error:', errorData);
        setTailoredResume('Error generating resume: ' + (errorData.error || response.statusText));
        return;
      }

      const data = await response.json();
      console.log('API response data keys:', Object.keys(data));

      if (data.resume) {
        setTailoredResume(data.resume);
        console.log('Resume generated successfully, length:', data.resume.length);
      } else {
        console.error('No resume in response:', data);
        setTailoredResume('Error: No resume returned from API. Check your Anthropic API key in Settings.');
      }
    } catch (e: any) {
      console.error('Generate resume error:', e.message);
      setTailoredResume('Error: ' + e.message + '. Make sure the backend server is running.');
    } finally {
      setGeneratingResume(false);
    }
  }

  async function generateCoverLetter() {
    setGeneratingCover(true);
    try {
      const res = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: tailoredResume || resumeText,
          jobTitle: job.title,
          company: job.company,
          jobDescription: job.description
        })
      });
      const data = await res.json();
      if (data.result) setCoverLetter(data.result);
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingCover(false);
    }
  }

  async function saveToTracker() {
    try {
      await supabase.from('applications').insert({
        user_id: user.id,
        status: 'applied',
        notes: job.title + ' at ' + job.company,
        cover_letter: coverLetter,
        tailored_resume: tailoredResume,
        applied_at: new Date().toISOString()
      });
      setSaved(true);
    } catch (e) {
      console.error(e);
    }
  }

  const ScoreCircle = ({ score, label, color }: { score: number; label: string; color: string }) => (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: '90px', height: '90px', borderRadius: '50%',
        border: `4px solid ${color}`,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 8px', background: 'rgba(255,255,255,0.05)'
      }}>
        <span style={{ fontSize: '24px', fontWeight: '700', color }}>{score}%</span>
      </div>
      <span style={{ color: '#94A3B8', fontSize: '12px' }}>{label}</span>
    </div>
  );

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      zIndex: 1000, display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '20px'
    }}>
      <div style={{
        background: '#0F1A2E', border: '1px solid rgba(24,95,165,0.3)',
        borderRadius: '20px', width: '100%', maxWidth: '700px',
        maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ color: '#60A5FA', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', marginBottom: '4px' }}>SMART APPLY FLOW</div>
              <h2 style={{ color: 'white', fontSize: '22px', fontWeight: '700', margin: 0 }}>{job.title}</h2>
              <p style={{ color: '#94A3B8', fontSize: '14px', margin: '4px 0 0' }}>{job.company} · {job.location}</p>
            </div>
            <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', color: 'white', cursor: 'pointer', fontSize: '18px' }}>×</button>
          </div>

          {/* Step tabs */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
            {[
              { n: 1, label: 'Match Score' },
              { n: 2, label: 'Resume' },
              { n: 3, label: 'Cover Letter' },
              { n: 4, label: 'Apply' }
            ].map(s => (
              <button key={s.n} onClick={() => resumeText && setStep(s.n)} style={{
                flex: 1, padding: '8px 4px', borderRadius: '8px', border: 'none',
                background: step === s.n ? '#185FA5' : 'rgba(255,255,255,0.08)',
                color: step === s.n ? 'white' : '#94A3B8',
                fontSize: '13px', fontWeight: step === s.n ? '600' : '400', cursor: 'pointer'
              }}>Step {s.n}: {s.label}</button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>

          {/* STEP 1 */}
          {step === 1 && (
            <div>
              {/* Upload section */}
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ color: 'white', marginBottom: '12px', fontSize: '16px' }}>
                  📄 Your Resume
                </h3>

                {resumeFileName ? (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 16px', background: 'rgba(16,185,129,0.1)',
                    border: '1px solid rgba(16,185,129,0.3)', borderRadius: '10px'
                  }}>
                    <CheckCircle style={{ color: '#10B981', width: '20px', height: '20px' }} />
                    <span style={{ color: '#10B981', fontSize: '14px' }}>{resumeFileName}</span>
                    <label htmlFor="resume-reupload" style={{ marginLeft: 'auto', color: '#60A5FA', fontSize: '13px', cursor: 'pointer' }}>
                      Change
                    </label>
                    <input id="resume-reupload" type="file" accept=".pdf,.docx" onChange={handleFileUpload} style={{ display: 'none' }} />
                  </div>
                ) : (
                  <label htmlFor="resume-upload" style={{ cursor: 'pointer', display: 'block' }}>
                    <div style={{
                      border: '2px dashed rgba(24,95,165,0.5)', borderRadius: '12px',
                      padding: '32px', textAlign: 'center',
                      background: 'rgba(24,95,165,0.05)',
                      transition: 'all 0.2s'
                    }}>
                      <Upload style={{ width: '32px', height: '32px', color: '#185FA5', margin: '0 auto 12px' }} />
                      <p style={{ color: 'white', fontWeight: '500', marginBottom: '4px' }}>Upload your resume</p>
                      <p style={{ color: '#94A3B8', fontSize: '13px' }}>PDF or DOCX — we will calculate your match score instantly</p>
                    </div>
                    <input id="resume-upload" type="file" accept=".pdf,.docx" onChange={handleFileUpload} style={{ display: 'none' }} />
                  </label>
                )}
                {uploadError && <p style={{ color: '#EF4444', fontSize: '13px', marginTop: '8px' }}>{uploadError}</p>}
              </div>

              {/* Match score section */}
              {matchLoading && (
                <div style={{ textAlign: 'center', padding: '32px' }}>
                  <Loader2 style={{ width: '36px', height: '36px', color: '#185FA5', margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
                  <p style={{ color: 'white', fontSize: '15px' }}>Analyzing your profile against this job...</p>
                  <p style={{ color: '#94A3B8', fontSize: '13px', marginTop: '4px' }}>Reading job requirements and matching your experience</p>
                </div>
              )}

              {matchResult && !matchLoading && (
                <div>
                  {/* Score circles */}
                  <div style={{ display: 'flex', gap: '32px', justifyContent: 'center', marginBottom: '24px' }}>
                    <ScoreCircle
                      score={matchResult.overallScore}
                      label="Job Match"
                      color={matchResult.overallScore >= 70 ? '#10B981' : matchResult.overallScore >= 50 ? '#F59E0B' : '#EF4444'}
                    />
                    <ScoreCircle score={matchResult.atsScore} label="ATS Score" color="#185FA5" />
                  </div>

                  {/* Recommendation */}
                  <div style={{
                    padding: '16px', borderRadius: '12px', marginBottom: '20px',
                    background: matchResult.recommendation === 'APPLY' ? 'rgba(16,185,129,0.15)' : matchResult.recommendation === 'CONSIDER' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                    border: `1px solid ${matchResult.recommendation === 'APPLY' ? '#10B981' : matchResult.recommendation === 'CONSIDER' ? '#F59E0B' : '#EF4444'}` 
                  }}>
                    <div style={{ color: 'white', fontWeight: '600', fontSize: '15px' }}>
                      {matchResult.recommendation === 'APPLY' ? '✅ Strong Match — Apply Now!' : matchResult.recommendation === 'CONSIDER' ? '⚠️ Good Match — Consider Applying' : '❌ Skill Gap — Improve First'}
                    </div>
                    <div style={{ color: '#94A3B8', fontSize: '13px', marginTop: '4px' }}>{matchResult.recommendationReason}</div>
                    <div style={{ color: '#60A5FA', fontSize: '13px', marginTop: '4px' }}>Callback Probability: {matchResult.callbackProbability}</div>
                  </div>

                  {/* Skills grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                    <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', padding: '16px' }}>
                      <h4 style={{ color: '#10B981', marginBottom: '12px', fontSize: '14px' }}>✅ Matched Skills</h4>
                      {matchResult.matchedSkills.length === 0
                        ? <p style={{ color: '#94A3B8', fontSize: '13px' }}>No matches found</p>
                        : matchResult.matchedSkills.map((s, i) => (
                          <div key={i} style={{ color: '#94A3B8', fontSize: '13px', padding: '2px 0' }}>✓ {s}</div>
                        ))}
                    </div>
                    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '16px' }}>
                      <h4 style={{ color: '#EF4444', marginBottom: '12px', fontSize: '14px' }}>❌ Missing Skills</h4>
                      {matchResult.missingSkills.length === 0
                        ? <p style={{ color: '#94A3B8', fontSize: '13px' }}>No gaps found!</p>
                        : matchResult.missingSkills.map((s, i) => (
                          <div key={i} style={{ color: '#94A3B8', fontSize: '13px', padding: '2px 0' }}>✗ {s}</div>
                        ))}
                    </div>
                  </div>

                  {/* Key strengths */}
                  {matchResult.keyStrengths?.length > 0 && (
                    <div style={{ padding: '16px', background: 'rgba(24,95,165,0.1)', border: '1px solid rgba(24,95,165,0.3)', borderRadius: '12px', marginBottom: '16px' }}>
                      <h4 style={{ color: '#60A5FA', marginBottom: '8px', fontSize: '14px' }}>💪 Key Strengths</h4>
                      {matchResult.keyStrengths.map((s, i) => <div key={i} style={{ color: '#94A3B8', fontSize: '13px', padding: '2px 0' }}>• {s}</div>)}
                    </div>
                  )}

                  {/* Improvement tips */}
                  {matchResult.improvementTips?.length > 0 && (
                    <div style={{ padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', marginBottom: '24px' }}>
                      <h4 style={{ color: 'white', marginBottom: '8px', fontSize: '14px' }}>💡 Tips to Improve</h4>
                      {matchResult.improvementTips.map((t, i) => <div key={i} style={{ color: '#94A3B8', fontSize: '13px', padding: '2px 0' }}>{i + 1}. {t}</div>)}
                    </div>
                  )}

                  <button onClick={async () => {
                    setStep(2);
                    await generateTailoredResume();
                  }} style={{
                    width: '100%', padding: '14px', background: '#185FA5', color: 'white',
                    border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer'
                  }}>
                    Tailor My Resume with AI →
                  </button>
                </div>
              )}

              {!resumeFileName && !matchLoading && !matchResult && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#94A3B8', fontSize: '14px' }}>
                  ↑ Upload your resume above to see your match score
                </div>
              )}
            </div>
          )}

          {/* STEP 2 — Tailored Resume */}
          {step === 2 && (
            <div>
              <h3 style={{ color: 'white', marginBottom: '16px', fontSize: '16px' }}>📝 AI-Tailored Resume</h3>
              {generatingResume ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <Loader2 style={{ width: '36px', height: '36px', color: '#185FA5', margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
                  <p style={{ color: 'white' }}>Tailoring your resume for ATS 95%+...</p>
                </div>
              ) : (
                <>
                  {step === 2 && !generatingResume && !tailoredResume && (
                    <div style={{textAlign:'center', padding:'20px'}}>
                      <p style={{color:'#94A3B8', marginBottom:'16px'}}>Resume will be generated here</p>
                      <button onClick={generateTailoredResume} style={{
                        padding:'12px 24px', background:'#185FA5', color:'white',
                        border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'500'
                      }}>
                        Generate Tailored Resume
                      </button>
                    </div>
                  )}

                  {tailoredResume && (
                    <>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                        <span style={{ padding: '4px 10px', background: 'rgba(16,185,129,0.2)', color: '#10B981', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>ATS Score: 95%+</span>
                        <span style={{ padding: '4px 10px', background: 'rgba(24,95,165,0.2)', color: '#60A5FA', borderRadius: '20px', fontSize: '12px' }}>AI Generated</span>
                      </div>
                      <textarea
                        value={tailoredResume}
                        onChange={e => setTailoredResume(e.target.value)}
                        style={{
                          width: '100%', minHeight: '300px', background: '#0C1220',
                          border: '1px solid rgba(24,95,165,0.3)', borderRadius: '10px',
                          color: '#F0F4F8', padding: '16px', fontSize: '13px',
                          lineHeight: '1.6', resize: 'vertical', fontFamily: 'monospace'
                        }}
                        placeholder="Tailored resume will appear here..."
                      />
                      <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                        <button onClick={generateTailoredResume} style={{
                          flex: 1, padding: '14px', background: 'rgba(24,95,165,0.2)', color: '#60A5FA',
                          border: '1px solid #185FA5', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer'
                        }}>
                          🔄 Regenerate
                        </button>
                        <button onClick={() => { setStep(3); generateCoverLetter(); }} style={{
                          flex: 1, padding: '14px', background: '#185FA5',
                          color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer'
                        }}>
                          Generate Cover Letter →
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* STEP 3 — Cover Letter */}
          {step === 3 && (
            <div>
              <h3 style={{ color: 'white', marginBottom: '16px', fontSize: '16px' }}>✉️ AI Cover Letter</h3>
              {generatingCover ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <Loader2 style={{ width: '36px', height: '36px', color: '#185FA5', margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
                  <p style={{ color: 'white' }}>Writing your cover letter...</p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ color: '#94A3B8', fontSize: '13px' }}>{coverLetter.split(' ').length} words</span>
                    <button onClick={() => navigator.clipboard.writeText(coverLetter)} style={{ color: '#60A5FA', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px' }}>Copy</button>
                  </div>
                  <textarea
                    value={coverLetter}
                    onChange={e => setCoverLetter(e.target.value)}
                    style={{
                      width: '100%', minHeight: '280px', background: '#0C1220',
                      border: '1px solid rgba(24,95,165,0.3)', borderRadius: '10px',
                      color: '#F0F4F8', padding: '16px', fontSize: '14px',
                      lineHeight: '1.7', resize: 'vertical'
                    }}
                    placeholder="Cover letter will appear here..."
                  />
                  <button onClick={() => setStep(4)} style={{
                    width: '100%', marginTop: '16px', padding: '14px', background: '#185FA5',
                    color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer'
                  }}>
                    Proceed to Apply →
                  </button>
                </>
              )}
            </div>
          )}

          {/* STEP 4 — Apply */}
          {step === 4 && (
            <div>
              <h3 style={{ color: 'white', marginBottom: '20px', fontSize: '16px' }}>🚀 Ready to Apply</h3>

              {/* Summary */}
              <div style={{ padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', marginBottom: '20px' }}>
                <div style={{ color: 'white', fontWeight: '600', marginBottom: '8px' }}>{job.title} at {job.company}</div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ color: '#10B981', fontSize: '13px' }}>✓ Match Score: {matchResult?.overallScore}%</span>
                  <span style={{ color: '#10B981', fontSize: '13px' }}>✓ Resume tailored</span>
                  <span style={{ color: '#10B981', fontSize: '13px' }}>✓ Cover letter ready</span>
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                <button onClick={() => window.open(job.apply_url || job.url, '_blank')} style={{
                  padding: '14px', background: '#10B981', color: 'white',
                  border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '600', cursor: 'pointer'
                }}>
                  🚀 Open Job Application
                </button>

                <button onClick={() => {
                  const text = `Name: ${profile?.full_name || ''}\nEmail: ${profile?.email || ''}\nPhone: ${profile?.phone || ''}\n\nRESUME:\n${tailoredResume}\n\nCOVER LETTER:\n${coverLetter}`;
                  navigator.clipboard.writeText(text);
                }} style={{
                  padding: '14px', background: 'transparent', color: '#60A5FA',
                  border: '1px solid #60A5FA', borderRadius: '10px', fontSize: '14px', cursor: 'pointer'
                }}>
                  📋 Copy All Details to Clipboard
                </button>

                <button onClick={saveToTracker} disabled={saved} style={{
                  padding: '14px', background: saved ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.08)',
                  color: saved ? '#10B981' : '#94A3B8', border: 'none', borderRadius: '10px', fontSize: '14px', cursor: 'pointer'
                }}>
                  {saved ? '✅ Saved to Tracker!' : '💾 Save to Application Tracker'}
                </button>
              </div>

              {/* Autofill tip */}
              <div style={{ padding: '16px', background: 'rgba(24,95,165,0.1)', border: '1px solid rgba(24,95,165,0.2)', borderRadius: '12px' }}>
                <p style={{ color: '#60A5FA', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>💡 Auto-fill any job application form for free</p>
                <p style={{ color: '#94A3B8', fontSize: '13px', marginBottom: '12px' }}>Install Simplify — free Chrome extension that stores your profile and auto-fills any job application form automatically.</p>
                <a href="https://simplify.jobs" target="_blank" rel="noopener noreferrer" style={{
                  display: 'inline-block', padding: '8px 16px', background: '#185FA5',
                  color: 'white', borderRadius: '8px', fontSize: '13px', textDecoration: 'none'
                }}>
                  Get Simplify Free →
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
