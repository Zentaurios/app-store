'use server'

import { 
  createSiweMessage, 
  verifySiweSignature,
  cleanupExpiredNonces
} from '@/lib/siwe/siwe-server'
import { getCurrentUser, clearAuth } from '@/lib/auth-server'
import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createPublicClient, http } from 'viem'
import { mainnet, base } from 'viem/chains'
import { normalize } from 'viem/ens'

export interface SiweMessageResult {
  success: boolean
  message?: string
  nonce?: string
  error?: string
}

export interface SiweAuthResult {
  success: boolean
  user?: any
  profile?: any
  error?: string
  redirectTo?: string
}

/**
 * Generate SIWE message for wallet authentication
 */
export async function generateSiweMessage(
  address: string, 
  domain?: string
): Promise<SiweMessageResult> {
  try {
    // Validate address format
    if (!address || !address.match(/^0x[a-fA-F0-9]{40}$/)) {
      return { success: false, error: 'Invalid wallet address format' }
    }

    // Use provided domain or extract from headers
    const authDomain = domain || process.env.NEXT_PUBLIC_APP_URL?.replace('https://', '') || 'localhost:3000'
    
    console.log('🔐 Generating SIWE message for:', address, 'domain:', authDomain)
    
    const { message, nonce } = await createSiweMessage(address, authDomain)
    
    return { 
      success: true, 
      message, 
      nonce 
    }
  } catch (error) {
    console.error('❌ SIWE message generation error:', error)
    return { 
      success: false, 
      error: 'Failed to generate authentication message' 
    }
  }
}

/**
 * Authenticate user with SIWE signature
 */
export async function authenticateWithSiwe(
  message: string,
  signature: string,
  address: string,
  domain?: string
): Promise<SiweAuthResult> {
  try {
    console.log('🔐 Starting SIWE authentication for:', address)

    // Validate inputs
    if (!message || !signature || !address) {
      return { success: false, error: 'Missing required authentication data' }
    }

    if (!address.match(/^0x[a-fA-F0-9]{40}$/)) {
      return { success: false, error: 'Invalid wallet address format' }
    }

    // Use provided domain or extract from environment
    const authDomain = domain || process.env.NEXT_PUBLIC_APP_URL?.replace('https://', '') || 'localhost:3000'
    
    // Verify SIWE signature
    const result = await verifySiweSignature(message, signature, address, authDomain)
    
    if (!result.success) {
      console.error('❌ SIWE authentication failed:', result.error)
      return result
    }

    console.log('✅ SIWE authentication successful for:', address)
    
    // Revalidate auth-dependent pages
    revalidatePath('/dashboard')
    revalidatePath('/profile')
    revalidatePath('/')

    return {
      success: true,
      user: result.user,
      profile: result.profile,
      redirectTo: '/dashboard'
    }

  } catch (error) {
    console.error('❌ SIWE authentication error:', error)
    return { 
      success: false, 
      error: 'Authentication failed - please try again' 
    }
  }
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('👋 User signing out...')
    
    // Clear authentication cookie
    await clearAuth()
    
    // Revalidate all pages to clear cached auth data
    revalidatePath('/', 'layout')
    
    console.log('✅ User signed out successfully')
    
    // Redirect to home page
    redirect('/')
    
  } catch (error) {
    console.error('❌ Sign out error:', error)
    return { success: false, error: 'Sign out failed' }
  }
}

/**
 * Get current authenticated user (server action)
 */
export async function getAuthenticatedUser() {
  return await getCurrentUser()
}

/**
 * Refresh user authentication
 */
export async function refreshAuth(): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, error } = await getCurrentUser()
    
    if (!user) {
      return { success: false, error: error || 'No authenticated user' }
    }
    
    // Revalidate auth-dependent pages
    revalidatePath('/dashboard')
    revalidatePath('/profile')
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Auth refresh error:', error)
    return { success: false, error: 'Failed to refresh authentication' }
  }
}

/**
 * Validate current session
 */
export async function validateCurrentSession(): Promise<{
  valid: boolean
  user?: any
  profile?: any
  error?: string
}> {
  const { user, profile, error } = await getCurrentUser()
  
  return {
    valid: !!user,
    user,
    profile,
    error
  }
}

/**
 * Admin function to cleanup expired authentication nonces
 * Should be called periodically (e.g., via cron job)
 */
export async function cleanupExpiredAuthNonces(): Promise<{ success: boolean; error?: string }> {
  try {
    await cleanupExpiredNonces()
    return { success: true }
  } catch (error) {
    console.error('❌ Nonce cleanup error:', error)
    return { success: false, error: 'Cleanup failed' }
  }
}

/**
 * Check if user has required permissions for action
 */
export async function checkPermissions(requiredRole?: string): Promise<{
  authorized: boolean
  user?: any
  profile?: any
  error?: string
}> {
  const { user, profile, error } = await getCurrentUser()
  
  if (!user || !profile) {
    return { authorized: false, error: error || 'Authentication required' }
  }
  
  if (requiredRole && profile.role !== requiredRole && profile.role !== 'admin') {
    return { 
      authorized: false, 
      user, 
      profile, 
      error: 'Insufficient permissions' 
    }
  }
  
  return { authorized: true, user, profile }
}

/**
 * Update user profile (authenticated action)
 */
export async function updateUserProfile(
  updates: Partial<{
    display_name: string
    username: string
    bio: string
  }>
): Promise<{ success: boolean; profile?: any; error?: string }> {
  try {
    const { user, profile } = await getCurrentUser()
    
    if (!user || !profile) {
      return { success: false, error: 'Authentication required' }
    }
    
    // Input validation
    if (updates.username && updates.username.length < 3) {
      return { success: false, error: 'Username must be at least 3 characters' }
    }
    
    if (updates.display_name && updates.display_name.length < 1) {
      return { success: false, error: 'Display name is required' }
    }
    
    // Update profile in database
    const { createClient } = await import('@/lib/supabase-server')
    const supabase = await createClient()
    
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)
      .select()
      .single()
    
    if (updateError) {
      console.error('❌ Profile update error:', updateError)
      return { success: false, error: 'Failed to update profile' }
    }
    
    // Revalidate profile pages
    revalidatePath('/profile')
    revalidatePath('/dashboard')
    
    return { success: true, profile: updatedProfile }
    
  } catch (error) {
    console.error('❌ Update profile error:', error)
    return { success: false, error: 'Update failed' }
  }
}



/**
 * Check if current user is a creator
 */
export async function checkCreatorStatus(): Promise<{
  isCreator: boolean
  profile?: any
  error?: string
}> {
  try {
    const { user, profile, error } = await getCurrentUser()
    
    if (!user || !profile) {
      return { isCreator: false, error: error || 'Not authenticated' }
    }
    
    return { 
      isCreator: !!profile.is_creator, 
      profile 
    }
    
  } catch (error) {
    console.error('❌ Check creator status error:', error)
    return { isCreator: false, error: 'Failed to check creator status' }
  }
}

/**
 * Get current session data (wrapper for getCurrentUser)
 */
export async function getCurrentSessionAction(): Promise<{
  success: boolean
  profile?: any
  error?: string
}> {
  try {
    const { user, profile, error } = await getCurrentUser()
    
    if (error || !user || !profile) {
      return { success: false, error: error || 'Not authenticated' }
    }
    
    return { success: true, profile }
    
  } catch (error) {
    console.error('❌ Get session error:', error)
    return { success: false, error: 'Failed to get session' }
  }
}

/**
 * Clear authentication session
 */
export async function clearAuthSession(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    await clearAuth()
    
    // Revalidate pages
    revalidatePath('/dashboard')
    revalidatePath('/profile')
    revalidatePath('/')
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ Clear session error:', error)
    return { success: false, error: 'Failed to clear session' }
  }
}

/**
 * Server-side ENS validation utility
 */
async function validateEnsOwnership(
  ensName: string, 
  walletAddress: string
): Promise<{ isValid: boolean; error?: string }> {
  try {
    console.log(`🔍 Validating ENS ownership: ${ensName} -> ${walletAddress}`)
    
    // Check if it's an ENS name
    const isEnsName = ensName.endsWith('.eth')
    const isBaseName = ensName.endsWith('.base.eth')
    
    if (!isEnsName && !isBaseName) {
      return { isValid: true } // Non-ENS names don't need validation
    }
    
    // Create appropriate client
    const client = createPublicClient({
      chain: isBaseName ? base : mainnet,
      transport: http()
    })
    
    try {
      // Get the address that owns this ENS name
      const resolvedAddress = await client.getEnsAddress({
        name: normalize(ensName)
      })
      
      console.log(`📍 ENS ${ensName} resolves to:`, resolvedAddress)
      console.log(`🎯 Expected wallet address:`, walletAddress)
      
      if (!resolvedAddress) {
        return { isValid: false, error: `ENS name "${ensName}" does not resolve to any address` }
      }
      
      // Compare addresses (case insensitive)
      const isValid = resolvedAddress.toLowerCase() === walletAddress.toLowerCase()
      
      if (!isValid) {
        return { 
          isValid: false, 
          error: `ENS name "${ensName}" belongs to ${resolvedAddress}, not your wallet ${walletAddress}` 
        }
      }
      
      console.log(`✅ ENS validation successful for ${ensName}`)
      return { isValid: true }
      
    } catch (resolveError) {
      console.error(`❌ ENS resolution failed for ${ensName}:`, resolveError)
      return { 
        isValid: false, 
        error: `Failed to resolve ENS name "${ensName}". It may not exist or be improperly configured.` 
      }
    }
    
  } catch (error) {
    console.error('❌ ENS validation error:', error)
    return { 
      isValid: false, 
      error: `ENS validation failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
    }
  }
}

/**
 * Validate multiple ENS names for a wallet
 */
async function validateMultipleEnsNames(
  names: string[], 
  walletAddress: string
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = []
  
  for (const name of names) {
    if (name.trim()) {
      const validation = await validateEnsOwnership(name.trim(), walletAddress)
      if (!validation.isValid && validation.error) {
        errors.push(validation.error)
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}
export async function activateCreatorStatus(creatorData: {
  displayName: string
  username: string
  bio: string
  website?: string
}): Promise<{
  success: boolean
  profile?: any
  error?: string
}> {
  try {
    const { user, profile } = await getCurrentUser()
    
    if (!user || !profile) {
      return { success: false, error: 'User not authenticated' }
    }
    
    if (profile.is_creator) {
      return { success: true, profile, error: 'User is already a creator' }
    }
    
    // Validate ENS names server-side for security
    console.log('🔍 Server-side ENS validation starting...')
    const ensValidation = await validateMultipleEnsNames(
      [creatorData.displayName, creatorData.username],
      profile.wallet_address
    )
    
    if (!ensValidation.isValid) {
      console.error('❌ ENS validation failed:', ensValidation.errors)
      return { 
        success: false, 
        error: `ENS validation failed: ${ensValidation.errors.join(', ')}` 
      }
    }
    
    console.log('✅ ENS validation passed')
    
    const supabase = await createClient()
    
    // Update profile with creator information
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({
        display_name: creatorData.displayName,
        username: creatorData.username,
        creator_bio: creatorData.bio,
        creator_portfolio_url: creatorData.website,
        is_creator: true,
        creator_activated_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)
      .select('*')
      .single()
    
    if (updateError) {
      console.error('❌ Creator activation error:', updateError)
      return { success: false, error: 'Failed to activate creator status: ' + updateError.message }
    }
    
    console.log('✅ Creator status activated for:', updatedProfile.wallet_address)
    
    // Refresh auth token with updated profile data
    const { refreshAuthToken } = await import('@/lib/siwe/siwe-server')
    const tokenRefresh = await refreshAuthToken(user.id)
    
    if (!tokenRefresh.success) {
      console.warn('⚠️ Failed to refresh auth token:', tokenRefresh.error)
      // Don't fail the whole operation, just log the warning
    } else {
      console.log('✅ Auth token refreshed with creator status')
    }
    
    // Revalidate pages
    revalidatePath('/dashboard')
    revalidatePath('/profile')
    revalidatePath('/')
    
    return { success: true, profile: updatedProfile }
    
  } catch (error) {
    console.error('❌ Activate creator status error:', error)
    return { success: false, error: 'Failed to activate creator status' }
  }
}
