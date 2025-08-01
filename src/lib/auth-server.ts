import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'

export interface AuthUser {
  id: string
  walletAddress: string
  type: 'siwe'
}

export interface AuthProfile {
  id: string
  wallet_address: string
  username: string
  display_name: string
  role: string
  auth_type: string
  created_at: string
  is_creator?: boolean
  creator_bio?: string
  creator_portfolio_url?: string
  creator_github_username?: string
  creator_experience_level?: string
  creator_activated_at?: string
}

export interface AuthResult {
  user: AuthUser | null
  profile: AuthProfile | null
  error: string | null
}

/**
 * Get the current authenticated user and profile
 * Use this in server components, API routes, and server actions
 * SIWE-based authentication only
 */
export async function getCurrentUser(): Promise<AuthResult> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) {
      return { user: null, profile: null, error: 'No authentication token' }
    }

    // Verify JWT token
    let decoded: any
    try {
      // Convert secret to Uint8Array for jose
      const secret = new TextEncoder().encode(process.env.WALLET_HASH_SECRET!)
      
      // Verify JWT token using jose
      const { payload } = await jwtVerify(token, secret, {
        issuer: 'base-app-store',
        audience: 'base-app-store-users'
      })
      
      decoded = payload
    } catch (error) {
      return { user: null, profile: null, error: 'Invalid authentication token' }
    }

    // Verify token type is SIWE
    if (decoded.type !== 'siwe') {
      return { user: null, profile: null, error: 'Invalid authentication method' }
    }

    // Check token expiration (24 hours)
    if (Date.now() - decoded.timestamp > 24 * 60 * 60 * 1000) {
      return { user: null, profile: null, error: 'Authentication expired' }
    }

    // NEW: Use profile data from JWT if available (post-creator-activation tokens)
    if (decoded.profile) {
      console.log('✅ Using profile data from JWT token')
      return {
        user: {
          id: decoded.userId || decoded.profile.id,
          walletAddress: decoded.walletAddress || decoded.profile.wallet_address,
          type: 'siwe'
        },
        profile: {
          id: decoded.profile.id,
          wallet_address: decoded.profile.wallet_address,
          username: decoded.profile.username || null,
          display_name: decoded.profile.display_name || null,
          role: decoded.profile.role || 'user',
          auth_type: 'siwe',
          created_at: decoded.profile.created_at || new Date().toISOString(),
          is_creator: decoded.profile.is_creator || false,
          creator_bio: decoded.profile.creator_bio || null,
          creator_portfolio_url: decoded.profile.creator_portfolio_url || null
        },
        error: null
      }
    }

    // FALLBACK: Get user profile from database (for older tokens)
    console.log('⚠️ Using database fallback for profile data')
    const supabase = await createClient()
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', decoded.userId)
      .single()

    if (profileError) {
      console.error('❌ Profile lookup error:', profileError)
      return { 
        user: { 
          id: decoded.userId, 
          walletAddress: decoded.walletAddress,
          type: 'siwe'
        }, 
        profile: null, 
        error: 'User profile not found' 
      }
    }

    // Return authenticated user and profile
    return {
      user: {
        id: decoded.userId,
        walletAddress: decoded.walletAddress,
        type: 'siwe'
      },
      profile,
      error: null
    }

  } catch (error) {
    console.error('❌ Get current user error:', error)
    return { user: null, profile: null, error: 'Authentication failed' }
  }
}

/**
 * Require authentication - redirect if not authenticated
 * Use this in server components that require auth
 */
export async function requireAuth(): Promise<{
  user: AuthUser
  profile: AuthProfile
}> {
  const { user, profile, error } = await getCurrentUser()
  
  if (!user || !profile) {
    const errorParam = error ? `?error=${encodeURIComponent(error)}` : ''
    redirect(`/login${errorParam}`)
  }
  
  return { user, profile }
}

/**
 * Check if current user is authenticated (boolean)
 * Use this for conditional rendering in server components
 */
export async function isAuthenticated(): Promise<boolean> {
  const { user } = await getCurrentUser()
  return !!user
}

/**
 * Get just the wallet address of current user (convenience function)
 */
export async function getCurrentWalletAddress(): Promise<string | null> {
  const { user } = await getCurrentUser()
  return user?.walletAddress || null
}

/**
 * Get just the user ID (fast check without profile query)
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) return null

    // Convert secret to Uint8Array for jose
    const secret = new TextEncoder().encode(process.env.WALLET_HASH_SECRET!)
    
    // Verify JWT token using jose
    const { payload: decoded } = await jwtVerify(token, secret, {
      issuer: 'base-app-store',
      audience: 'base-app-store-users'
    })
    
    // Check token type and expiration
    if (decoded.type !== 'siwe') return null
    if (Date.now() - (decoded.timestamp as number) > 24 * 60 * 60 * 1000) return null

    return decoded.userId as string
  } catch {
    return null
  }
}

/**
 * Require specific user role
 */
export async function requireRole(role: string): Promise<{
  user: AuthUser
  profile: AuthProfile
}> {
  const { user, profile } = await requireAuth()
  
  if (profile.role !== role) {
    redirect('/unauthorized')
  }
  
  return { user, profile }
}

/**
 * Check if user has specific role
 */
export async function hasRole(role: string): Promise<boolean> {
  const { profile } = await getCurrentUser()
  return profile?.role === role
}

/**
 * Validate session and refresh if needed
 * Use this in middleware or for session health checks
 */
export async function validateSession(): Promise<{
  valid: boolean
  needsRefresh: boolean
  error?: string
}> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) {
      return { valid: false, needsRefresh: false, error: 'No token' }
    }

    // Convert secret to Uint8Array for jose
    const secret = new TextEncoder().encode(process.env.WALLET_HASH_SECRET!)
    
    // Verify JWT token using jose
    const { payload: decoded } = await jwtVerify(token, secret, {
      issuer: 'base-app-store',
      audience: 'base-app-store-users'
    })

    if (decoded.type !== 'siwe') {
      return { valid: false, needsRefresh: false, error: 'Invalid token type' }
    }

    const age = Date.now() - (decoded.timestamp as number)
    const maxAge = 24 * 60 * 60 * 1000 // 24 hours

    if (age > maxAge) {
      return { valid: false, needsRefresh: false, error: 'Token expired' }
    }

    // Check if token needs refresh (older than 12 hours)
    const needsRefresh = age > 12 * 60 * 60 * 1000

    return { valid: true, needsRefresh }

  } catch (error) {
    return { 
      valid: false, 
      needsRefresh: false, 
      error: 'Token validation failed' 
    }
  }
}

/**
 * Clear authentication (for sign out)
 */
export async function clearAuth(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete('auth-token')
}
