'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useAccount } from 'wagmi'
import { generateSiweMessage, authenticateWithSiwe } from '@/app/actions/siwe-auth'
import { getCurrentSession } from '@/lib/auth-client'

interface AuthProfile {
  id: string
  wallet_address: string
  display_name: string
  username: string
  role: string
  auth_type: string
  created_at: string
}

interface AuthState {
  profile: AuthProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  mounted: boolean
  error: string | null
}

interface OnchainKitAuthContextType extends AuthState {
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  refreshAuth: () => Promise<void>
}

const OnchainKitAuthContext = createContext<OnchainKitAuthContextType | null>(null)

export function useOnchainKitAuth() {
  const context = useContext(OnchainKitAuthContext)
  if (!context) {
    throw new Error('useOnchainKitAuth must be used within OnchainKitAuthProvider')
  }
  return context
}

interface OnchainKitAuthProviderProps {
  children: ReactNode
}

export function OnchainKitAuthProvider({ children }: OnchainKitAuthProviderProps) {
  const [mounted, setMounted] = useState(false)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { address, isConnected } = useAccount()

  // Hydration fix
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check existing session on mount and wallet connection
  useEffect(() => {
    if (mounted) {
      checkExistingSession()
    }
  }, [mounted, isConnected, address])

  const checkExistingSession = async () => {
    if (!mounted) return

    try {
      setIsLoading(true)
      setError(null)
      
      const session = await getCurrentSession()
      
      if (session.success && session.profile) {
        setProfile(session.profile)
      } else {
        setProfile(null)
      }
    } catch (error) {
      console.error('Session check error:', error)
      setProfile(null)
    } finally {
      setIsLoading(false)
    }
  }

  const signIn = async () => {
    if (!address || !isConnected) {
      setError('Wallet not connected')
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      // Generate SIWE message
      const messageResult = await generateSiweMessage(address)
      if (!messageResult.success || !messageResult.message) {
        throw new Error(messageResult.error || 'Failed to generate message')
      }

      // Request signature from wallet
      const { signMessageAsync } = await import('wagmi/actions')
      const signature = await signMessageAsync({
        message: messageResult.message
      })

      // Authenticate with server
      const authResult = await authenticateWithSiwe(
        messageResult.message,
        signature,
        address
      )

      if (!authResult.success) {
        throw new Error(authResult.error || 'Authentication failed')
      }

      if (authResult.profile) {
        setProfile(authResult.profile)
      }

    } catch (error: any) {
      console.error('SIWE auth error:', error)
      setError(error.message || 'Authentication failed')
      setProfile(null)
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setIsLoading(true)
      
      // Clear server session
      const { clearAuthSession } = await import('@/app/actions/siwe-auth')
      await clearAuthSession()
      
      // Clear local state
      setProfile(null)
      setError(null)
      
    } catch (error) {
      console.error('Sign out error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const refreshAuth = async () => {
    await checkExistingSession()
  }

  const contextValue: OnchainKitAuthContextType = {
    profile,
    isLoading,
    isAuthenticated: !!profile,
    mounted,
    error,
    signIn,
    signOut,
    refreshAuth
  }

  return (
    <OnchainKitAuthContext.Provider value={contextValue}>
      {children}
    </OnchainKitAuthContext.Provider>
  )
}

export default OnchainKitAuthProvider