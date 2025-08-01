'use client'

import { useAuth } from '@/lib/auth-context'

/**
 * Safe wrapper for useAuth that handles loading states gracefully
 * Returns null for auth context if not yet available
 */
export function useSafeAuth() {
  try {
    return useAuth()
  } catch (error) {
    // Auth context not available yet
    return null
  }
}

/**
 * Hook that returns true when auth context is ready
 */
export function useAuthReady() {
  try {
    const auth = useAuth()
    return auth.mounted
  } catch (error) {
    return false
  }
}

export default useSafeAuth
