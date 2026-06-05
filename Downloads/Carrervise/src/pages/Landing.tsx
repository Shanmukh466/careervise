import { useState } from 'react'
import { Search, Brain, FileText, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Landing() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const { signUp, signIn } = useAuth()
  const navigate = useNavigate()

  const handleSignUp = async () => {
    const error = await signUp(email, password, name)
    if (error) setMessage(error)
    else navigate('/app')
  }

  const handleSignIn = async () => {
    const error = await signIn(email, password)
    if (error) setMessage(error)
    else navigate('/app')
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0C1220', fontFamily: 'Inter, sans-serif' }}>
      <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '80px 48px', display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '60px', alignItems: 'center' }}>
        {/* LEFT SIDE (60%) */}
        <div>
          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 16px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', borderRadius: '24px', marginBottom: '24px' }}>
            <span style={{ fontSize: '13px', color: '#185FA5', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>AI-Powered Career Platform</span>
          </div>

          {/* H1 */}
          <h1 style={{ fontSize: '64px', fontWeight: 700, color: '#FFFFFF', marginBottom: '20px', lineHeight: 1.1, fontFamily: 'Sora, sans-serif' }}>
            Apply smarter.<br />
            Land faster.
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '18px', color: '#7B8FA6', marginBottom: '48px', maxWidth: '520px', lineHeight: 1.6, fontFamily: 'Inter, sans-serif' }}>
            Careervise finds fresh jobs, matches them to your resume, tailors ATS-friendly applications and tracks every opportunity from applied to offer.
          </p>

          {/* Feature Grid 2x2 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Search size={20} color="#185FA5" />
              </div>
              <span style={{ fontSize: '15px', color: '#FFFFFF', fontWeight: 500, fontFamily: 'Inter, sans-serif' }}>Fresh jobs updated hourly</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Brain size={20} color="#185FA5" />
              </div>
              <span style={{ fontSize: '15px', color: '#FFFFFF', fontWeight: 500, fontFamily: 'Inter, sans-serif' }}>AI resume tailoring</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={20} color="#185FA5" />
              </div>
              <span style={{ fontSize: '15px', color: '#FFFFFF', fontWeight: 500, fontFamily: 'Inter, sans-serif' }}>ATS score 95%+</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(24, 95, 165, 0.15)', border: '1px solid rgba(24, 95, 165, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={20} color="#185FA5" />
              </div>
              <span style={{ fontSize: '15px', color: '#FFFFFF', fontWeight: 500, fontFamily: 'Inter, sans-serif' }}>Smart apply flow</span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE (40%) */}
        <div style={{ background: '#111927', border: '1px solid rgba(24, 95, 165, 0.2)', borderRadius: '20px', padding: '40px' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#FFFFFF', marginBottom: '8px', fontFamily: 'Sora, sans-serif' }}>Get started free</h2>
          <p style={{ fontSize: '14px', color: '#7B8FA6', marginBottom: '32px', fontFamily: 'Inter, sans-serif' }}>Join thousands landing jobs faster</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: '#7B8FA6', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>Full name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  background: '#0C1220',
                  border: '1px solid rgba(24, 95, 165, 0.3)',
                  borderRadius: '10px',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', color: '#7B8FA6', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  background: '#0C1220',
                  border: '1px solid rgba(24, 95, 165, 0.3)',
                  borderRadius: '10px',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', color: '#7B8FA6', marginBottom: '8px', fontFamily: 'Inter, sans-serif' }}>Password</label>
              <input
                type="password"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  background: '#0C1220',
                  border: '1px solid rgba(24, 95, 165, 0.3)',
                  borderRadius: '10px',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            </div>

            <button
              onClick={handleSignUp}
              style={{
                width: '100%',
                padding: '14px',
                background: '#185FA5',
                border: 'none',
                borderRadius: '10px',
                color: '#FFFFFF',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: 'Inter, sans-serif',
                cursor: 'pointer',
              }}
            >
              Sign Up
            </button>

            {message && (
              <p style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
                {message}
              </p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', margin: '8px 0' }}>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.1)' }} />
              <span style={{ fontSize: '13px', color: '#7B8FA6', fontFamily: 'Inter, sans-serif' }}>or</span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.1)' }} />
            </div>

            <button
              onClick={handleSignIn}
              style={{
                width: '100%',
                padding: '14px',
                background: 'transparent',
                border: '1px solid rgba(24, 95, 165, 0.3)',
                borderRadius: '10px',
                color: '#185FA5',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: 'Inter, sans-serif',
                cursor: 'pointer',
              }}
            >
              Already have an account? Sign in
            </button>

            <p style={{ textAlign: 'center', fontSize: '13px', color: '#7B8FA6', marginTop: '8px', fontFamily: 'Inter, sans-serif' }}>
              No credit card required · Free forever
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
