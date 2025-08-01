'use client'

/**
 * Client-side auth utilities that work with server actions
 * NO API CALLS - uses server actions only
 */

interface SessionResult {
  success: boolean
  profile?: any
  error?: string
}

/**
 * Get current session using server action (no API call)
 */
export async function getCurrentSession(): Promise<SessionResult> {
  try {
    // Use server action instead of direct import
    const { getCurrentSessionAction } = await import('@/app/actions/siwe-auth')
    return await getCurrentSessionAction()
  } catch (error) {
    console.error('Session check error:', error)
    return { success: false, error: 'Session check failed' }
  }
}

/**
 * Check if user is authenticated (client-side check)
 */
export function isAuthenticated(): boolean {
  // Check for auth cookie existence (basic client check)
  if (typeof document === 'undefined') return false
  
  return document.cookie.includes('auth-token=')
}

/**
 * Get wallet address from session without API call
 */
export async function getWalletAddress(): Promise<string | null> {
  try {
    const session = await getCurrentSession()
    return session.profile?.wallet_address || null
  } catch (error) {
    console.error('Get wallet address error:', error)
    return null
  }
}