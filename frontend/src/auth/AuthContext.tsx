import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { apiGetMe } from '../lib/api'
import { supabase } from '../lib/supabase'

type Me = { id: string; email: string; role: string }

type AuthState = {
  token: string | null
  me: Me | null
  loading: boolean
  setToken: (t: string | null) => void
  refreshMe: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  const applySession = useCallback(async (session: Session | null) => {
    const accessToken = session?.access_token ?? null
    setTokenState(accessToken)
    if (!accessToken) {
      setMe(null)
      return
    }
    try {
      setMe(await apiGetMe())
    } catch {
      setMe(null)
      setTokenState(null)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      if (!mounted) return
      await applySession(data.session)
      if (mounted) setLoading(false)
    })()

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySession(session)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [applySession])

  const setToken = (t: string | null) => {
    // Login/register already create a Supabase session; keep this for page compatibility.
    setTokenState(t)
    if (!t) void supabase.auth.signOut()
  }

  const logout = () => {
    void supabase.auth.signOut()
    setTokenState(null)
    setMe(null)
  }

  const refreshMe = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await applySession(data.session)
  }, [applySession])

  const value = useMemo<AuthState>(
    () => ({ token, me, loading, setToken, refreshMe, logout }),
    [token, me, loading, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
