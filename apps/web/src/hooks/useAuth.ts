'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAuthStore } from '../stores/auth.store'
import { api } from '../lib/api'

export function useAuth(requireAuth = true) {
  const { accessToken, user, clearAuth } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    if (requireAuth && !accessToken) {
      router.push('/login')
    }
  }, [accessToken, requireAuth, router])

  const logout = async () => {
    try {
      await api.post('/api/auth/logout', {}, { withCredentials: true })
    } catch {
      // Ignora erro no logout
    }
    clearAuth()
    router.push('/login')
  }

  return { isAuthenticated: !!accessToken, user, logout }
}