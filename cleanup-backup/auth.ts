import { cookies } from 'next/headers'
import { verify } from 'jsonwebtoken'
import { createClient } from '@/lib/supabase-server'

/**
 * Get the current authenticated user and their wallet address
 * Use this in server components, API routes, and server actions
 * Now works with JWT-based authentication
 */
export async function getCurrentUser() {
  try {
    // Get JWT token from cookies
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) {
      return { user: null, profile: null, walletAddress: null, error: 'No auth token' }
    }

    // Verify JWT token
    let decoded
    try {
      decoded = verify(token, process.env.WALLET_HASH_SECRET!) as any
    } catch (error) {
      return { user: null, profile: null, walletAddress: null, error: 'Invalid token' }
    }

    // Check if token is expired (24 hours)
    if (Date.now() - decoded.timestamp > 24 * 60 * 60 * 1000) {
      return { user: null, profile: null, walletAddress: null, error: 'Token expired' }
    }

    // Create Supabase client for database queries
    const supabase = await createClient()

    // Get the user's profile using the user ID from the token
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', decoded.userId)
      .single()

    if (profileError) {
      console.error('Profile lookup error:', profileError)
      return { 
        user: { id: decoded.userId, wallet_address: decoded.walletAddress }, 
        profile: null, 
        walletAddress: decoded.walletAddress,
        error: 'Profile not found' 
      }
    }

    // Create user object from token data
    const user = {
      id: decoded.userId,
      wallet_address: decoded.walletAddress,
      security_level: decoded.securityLevel || 'basic'
    }

    return { 
      user, 
      profile, 
      walletAddress: decoded.walletAddress,
      error: null 
    }

  } catch (error) {
    console.error('Get current user error:', error)
    return { user: null, profile: null, walletAddress: null, error: 'Failed to get user' }
  }
}

/**
 * Get just the wallet address of the current user (convenience function)
 */
export async function getCurrentWalletAddress(): Promise<string | null> {
  const { walletAddress } = await getCurrentUser()
  return walletAddress
}

/**
 * Check if the current user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const { user } = await getCurrentUser()
  return !!user
}

/**
 * Get user ID from JWT token (fast check without database query)
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) return null

    const decoded = verify(token, process.env.WALLET_HASH_SECRET!) as any
    
    // Check if token is expired
    if (Date.now() - decoded.timestamp > 24 * 60 * 60 * 1000) {
      return null
    }

    return decoded.userId
  } catch {
    return null
  }
}
