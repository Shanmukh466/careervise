import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { getProfile, saveProfile, type Profile } from '../lib/storage'

type AuthContextValue = { user: User | null; session: Session | null; profile: Profile; loading: boolean; signUp: (email: string, password: string, name: string) => Promise<string | null>; signIn: (email: string, password: string) => Promise<string | null>; signOut: () => Promise<void>; updateProfile: (profile: Profile) => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile>(getProfile())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setUser(data.session?.user ?? null); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setUser(nextSession?.user ?? null) })
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    session,
    profile,
    loading,
    signUp: async (email, password, name) => {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
      if (error) return error.message
      const nextProfile = { ...profile, email, full_name: name }
      setProfile(nextProfile); saveProfile(nextProfile)
      if (data.user) await supabase.from('profiles').upsert({ id: data.user.id, email, full_name: name })
      return null
    },
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return error?.message ?? null
    },
    signOut: async () => { await supabase.auth.signOut() },
    updateProfile: async (nextProfile) => {
      setProfile(nextProfile); saveProfile(nextProfile)
      if (user) await supabase.from('profiles').upsert({ id: user.id, ...nextProfile })
    },
  }), [loading, profile, session, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
