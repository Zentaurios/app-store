'use client'

// Client-side auth service that calls server actions via API
import { toast } from 'react-hot-toast'

export interface AuthResult {
  user: any
  profile: any
  session: any
  securityWarnings?: string[]
  error?: string
}

export interface SecurityContext {
  deviceFingerprint?: string
  enhancedMessaging?: boolean
  userAgent?: string
  timestamp: number
}

export class ClientWalletAuth {
  /**
   * Authenticate wallet via API route (not direct server action)
   */
  static async authenticate(
    address: string,
    signature: string,
    message: string,
    securityContext?: SecurityContext
  ): Promise<AuthResult> {
    try {
      const response = await fetch('/api/auth/wallet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address,
          signature,
          message,
          securityContext: securityContext || {
            userAgent: navigator.userAgent,
            timestamp: Date.now()
          }
        })
      })

      const result = await response.json()
      
      if (!response.ok) {
        return { user: null, profile: null, session: null, error: result.error || 'Authentication failed' }
      }

      return result
    } catch (error) {
      console.error('Client auth error:', error)
      return { user: null, profile: null, session: null, error: 'Network error' }
    }
  }

  /**
   * Get current user profile via server action (secure)
   */
  static async getCurrentProfile(): Promise<{ profile: any; user: any; error?: string }> {
    try {
      console.log('🔍 Checking current profile via server action...')
      
      // Use server action instead of API call
      const { getCurrentSessionAction } = await import('@/app/actions/siwe-auth')
      const result = await getCurrentSessionAction()
      
      console.log('📡 Server action response:', result.success, !!result.profile)
      
      if (!result.success || !result.profile) {
        return { profile: null, user: null, error: result.error || 'Not authenticated' }
      }
      
      // Convert to expected format
      const user = {
        id: result.profile.id,
        walletAddress: result.profile.wallet_address,
        type: 'siwe'
      }
      
      console.log('✅ Profile server action success:', !!result.profile, !!user)
      
      return {
        profile: result.profile,
        user,
        authenticated: true,
        authType: 'siwe'
      }
    } catch (error) {
      console.error('❌ Get current profile error:', error)
      return { profile: null, user: null, error: 'Session check failed' }
    }
  }

  /**
   * Get profile by wallet address via API route (DEPRECATED - use getCurrentProfile)
   * @deprecated Use getCurrentProfile() instead for security
   */
  static async getProfile(address: string): Promise<{ profile: any; user: any; error?: string }> {
    console.warn('getProfile(address) is deprecated for security reasons. Use getCurrentProfile() instead.')
    return this.getCurrentProfile()
  }

  /**
   * Sign out via API route
   */
  static async signOut(): Promise<{ error?: string }> {
    try {
      const response = await fetch('/api/auth/signout', { method: 'POST' })
      
      if (!response.ok) {
        const result = await response.json()
        return { error: result.error || 'Sign out failed' }
      }

      return {}
    } catch (error) {
      console.error('Sign out error:', error)
      return { error: 'Network error' }
    }
  }
}

export default ClientWalletAuth
