'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useAccount, useSignMessage } from 'wagmi'

interface AuthProfile {
  id: string
  wallet_address: string
  display_name: string
  username: string
  role: string
  auth_type: string
  created_at: string
  is_creator: boolean
  creator_bio?: string
  creator_portfolio_url?: string
  creator_github_username?: string
  creator_experience_level?: string
  creator_activated_at?: string
}

interface AuthContextType {
  profile: AuthProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  isCreator: boolean
  mounted: boolean
  error: string | null
  signIn: (signMessageAsync: any) => Promise<void>
  signOut: () => Promise<void>
  refreshAuth: () => Promise<void>
  activateCreator: (creatorData: {
    bio: string
    portfolioUrl?: string
    githubUsername?: string
    experienceLevel?: string
  }) => Promise<void>
}

// Create context with default values
const AuthContext = createContext<AuthContextType>({
  profile: null,
  isLoading: false,
  isAuthenticated: false,
  isCreator: false,
  mounted: false,
  error: null,
  signIn: async () => {},
  signOut: async () => {},
  refreshAuth: async () => {},
  activateCreator: async () => {}
})

export function useAuth() {
  const context = useContext(AuthContext)
  // Always return the context - it now has safe defaults
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [mounted, setMounted] = useState(false)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { address, isConnected } = useAccount()

  // Hydration fix
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check session on mount and wallet changes
  useEffect(() => {
    if (mounted) {
      checkSession()
    }
  }, [mounted, isConnected, address])

  const checkSession = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const { getCurrentSessionAction } = await import('@/app/actions/siwe-auth')
      const result = await getCurrentSessionAction()
      
      if (result.success && result.profile) {
        setProfile(result.profile)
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

  const signIn = async (signMessageAsync: any) => {
    if (!address || !isConnected) {
      setError('Wallet not connected')
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const { generateSiweMessage, authenticateWithSiwe } = await import('@/app/actions/siwe-auth')
      
      // Generate SIWE message
      const messageResult = await generateSiweMessage(address, window.location.host)
      if (!messageResult.success) {
        throw new Error(messageResult.error || 'Failed to generate message')
      }

      // Sign message
      const signature = await signMessageAsync({
        message: messageResult.message!
      })

      // Authenticate
      const authResult = await authenticateWithSiwe(
        messageResult.message!,
        signature,
        address,
        window.location.host
      )

      if (!authResult.success) {
        throw new Error(authResult.error || 'Authentication failed')
      }

      setProfile(authResult.profile!)
    } catch (error: any) {
      console.error('Sign in error:', error)
      setError(error.message || 'Authentication failed')
      throw error // Re-throw to allow component-level error handling
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setIsLoading(true)
      
      const { clearAuthSession } = await import('@/app/actions/siwe-auth')
      await clearAuthSession()
      
      setProfile(null)
      setError(null)
    } catch (error) {
      console.error('Sign out error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const refreshAuth = async () => {
    await checkSession()
  }

  const activateCreator = async (creatorData: {
    bio: string
    portfolioUrl?: string
    githubUsername?: string
    experienceLevel?: string
  }) => {
    try {
      setIsLoading(true)
      setError(null)
      
      const { activateCreatorStatus } = await import('@/app/actions/siwe-auth')
      const result = await activateCreatorStatus({
        displayName: profile?.display_name || '',
        username: profile?.username || '',
        bio: creatorData.bio,
        website: creatorData.portfolioUrl
      })
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to activate creator status')
      }
      
      // Refresh auth to get updated profile
      await checkSession()
      
    } catch (error: any) {
      console.error('Activate creator error:', error)
      setError(error.message || 'Failed to activate creator status')
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const contextValue: AuthContextType = {
    profile,
    isLoading,
    isAuthenticated: !!profile,
    isCreator: !!profile?.is_creator,
    mounted,
    error,
    signIn,
    signOut,
    refreshAuth,
    activateCreator
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
