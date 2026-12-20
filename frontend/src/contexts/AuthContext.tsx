import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'

export interface UserInfo {
  id: string
  email: string
  full_name: string
  role: string
  parent_level: string | null
  parent_id: string | null
  parent_name: string | null
  access_all_children: boolean
  community_ids: string[]
  connection_ids: string[]
  water_committee_id: string | null
  partner_id: string | null
  organization_id: string | null
}

interface AuthState {
  token: string | null
  isAuthenticated: boolean
  user: UserInfo | null
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isAdmin: boolean
  isField: boolean
  /** Create and delete records, add people (system administrator, administrator). */
  canManage: boolean
  /** Edit records, record payments, bills and expenses (also the treasurer). Viewers only read. */
  canEdit: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

// Treasurers administer billing from the office; only operators/readers work in the field.
const ADMIN_ROLES = ['super_admin', 'admin', 'editor', 'viewer']
const FIELD_ROLES = ['operator']
const MANAGE_ROLES = ['super_admin', 'admin']
const EDIT_ROLES = [...MANAGE_ROLES, 'editor']

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({
    token: localStorage.getItem('flow_token'),
    isAuthenticated: !!localStorage.getItem('flow_token'),
    user: null,
  })

  const fetchUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me')
      setAuth((prev) => ({ ...prev, user: res.data }))
    } catch {
      // token invalid — clear it
      localStorage.removeItem('flow_token')
      setAuth({ token: null, isAuthenticated: false, user: null })
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password })
    const token = res.data.access_token
    localStorage.setItem('flow_token', token)
    setAuth({ token, isAuthenticated: true, user: null })
    // Fetch user info right away
    try {
      const meRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      setAuth({ token, isAuthenticated: true, user: meRes.data })
    } catch {
      // proceed without user info — will retry on mount
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('flow_token')
    setAuth({ token: null, isAuthenticated: false, user: null })
  }, [])

  useEffect(() => {
    if (auth.isAuthenticated && !auth.user) {
      fetchUser()
    }
  }, [auth.isAuthenticated, auth.user, fetchUser])

  const isAdmin = !!auth.user && ADMIN_ROLES.includes(auth.user.role)
  const isField = !!auth.user && FIELD_ROLES.includes(auth.user.role)
  const canManage = !!auth.user && MANAGE_ROLES.includes(auth.user.role)
  const canEdit = !!auth.user && EDIT_ROLES.includes(auth.user.role)

  return (
    <AuthContext.Provider value={{ ...auth, login, logout, isAdmin, isField, canManage, canEdit }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
