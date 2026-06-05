import { useState } from 'react'
import { Save, Settings as SettingsIcon, CheckCircle, Key, User } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function Settings() {
  const { profile, updateProfile } = useAuth()
  const [form, setForm] = useState(profile)
  const [saved, setSaved] = useState(false)

  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSave = async () => {
    await updateProfile(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const fieldGroups = [
    {
      title: 'Personal Information',
      icon: <User size={16} color="#185FA5" />,
      fields: [
        { key: 'full_name' as const, placeholder: 'Full name', label: 'Full Name' },
        { key: 'email' as const, placeholder: 'Email address', label: 'Email' },
        { key: 'phone' as const, placeholder: 'Phone number', label: 'Phone' },
        { key: 'location' as const, placeholder: 'City, Country', label: 'Location' },
        { key: 'linkedin_url' as const, placeholder: 'https://linkedin.com/in/...', label: 'LinkedIn URL' },
        { key: 'portfolio_url' as const, placeholder: 'https://yoursite.com', label: 'Portfolio URL' },
      ],
    },
  ]

  return (
    <div className="cv-page cv-fade-in" style={{ maxWidth: '760px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '20px', marginBottom: '12px' }}>
          <SettingsIcon size={12} color="#10B981" />
          <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>Account Settings</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px', fontFamily: 'Inter, sans-serif' }}>Settings</h1>
        <p style={{ fontSize: '14px', color: '#94A3B8', fontFamily: 'Inter, sans-serif' }}>Manage your profile and API keys.</p>
      </div>

      {/* Personal info */}
      {fieldGroups.map(({ title, icon, fields }) => (
        <div key={title} className="cv-card" style={{ padding: '24px 28px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid rgba(24,95,165,0.15)' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(24,95,165,0.12)', border: '1px solid rgba(24,95,165,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {icon}
            </div>
            <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '15px', color: '#F0F4F8' }}>{title}</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            {fields.map(({ key, placeholder, label }) => (
              <div key={key}>
                <label className="cv-label">{label}</label>
                <input
                  className="cv-input"
                  placeholder={placeholder}
                  value={String((form as unknown as Record<string, string>)[key] || '')}
                  onChange={(e) => update(key, e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* API Key */}
      <div className="cv-card" style={{ padding: '24px 28px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid rgba(24,95,165,0.15)' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Key size={16} color="#F59E0B" />
          </div>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: '15px', color: '#F0F4F8' }}>AI Configuration</h3>
        </div>
        <div>
          <label className="cv-label">Anthropic API Key</label>
          <input
            className="cv-input"
            type="password"
            placeholder="sk-ant-... (enables AI cover letters and resume tailoring)"
            value={form.anthropic_api_key || ''}
            onChange={(e) => update('anthropic_api_key', e.target.value)}
            style={{ marginTop: '6px' }}
          />
          <p style={{ fontSize: '12px', color: '#7B8FA6', marginTop: '6px' }}>
            Get your key at <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: '#185FA5' }}>console.anthropic.com</a>. Keys are stored locally only.
          </p>
        </div>
      </div>

      {/* Save */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button className="cv-btn-primary" onClick={handleSave} style={{ padding: '12px 28px', fontSize: '15px' }}>
          <Save size={16} /> Save Settings
        </button>
        {saved && (
          <span className="cv-alert-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}>
            <CheckCircle size={14} /> Settings saved!
          </span>
        )}
      </div>
    </div>
  )
}
