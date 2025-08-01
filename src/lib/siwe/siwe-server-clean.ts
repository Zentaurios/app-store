'use server'

import { SiweMessage } from 'siwe'
import { createClient } from '@/lib/supabase-server'
import { cookies } from 'next/headers'
import { sign } from 'jsonwebtoken'

export interface SiweAuthResult {
  success: boolean
  user?: any
  profile?: any
  error?: string
  warnings?: string[]
}

export interface SiweMessageData {
  message: string
  nonce: string
}

/**
 * Generate a proper SIWE message according to EIP-4361
 */
export async function createSiweMessage(
  address: string, 
  domain: string
): Promise<SiweMessageData> {
  const nonce = generateSecureNonce()
  
  const siweMessage = new SiweMessage({
    domain,
    address,
    statement: 'Sign in to Base App Store with your Ethereum account.',
    uri: `https://${domain}`,
    version: '1',
    chainId: 8453, // Base mainnet
    nonce,
    issuedAt: new Date().toISOString(),
    expirationTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
    notBefore: new Date().toISOString(),
    requestId: generateRequestId(),
    resources: [
      `https://${domain}/dashboard`,
      `https://${domain}/api/profile`,
      `https://${domain}/api/apps`
    ]
  })

  return {
    message: siweMessage.prepareMessage(),
    nonce
  }
}

/**
 * Verify SIWE signature and create authenticated session
 */
export async function verifySiweSignature(
  message: string,
  signature: string,
  address: string,
  domain: string
): Promise<SiweAuthResult> {
  try {
    console.log('🔐 Starting SIWE verification for:', address)
    
    // Parse and verify the SIWE message
    let siweMessage: SiweMessage
    try {
      siweMessage = new SiweMessage(message)
    } catch (error) {
      console.error('❌ SIWE message parsing failed:', error)
      return { success: false, error: 'Invalid SIWE message format' }
    }

    // Domain validation for security
    if (siweMessage.domain !== domain) {
      console.error('❌ Domain mismatch:', siweMessage.domain, 'vs', domain)
      return { success: false, error: 'Domain mismatch - possible phishing attempt' }
    }

    // Address validation
    if (siweMessage.address.toLowerCase() !== address.toLowerCase()) {
      console.error('❌ Address mismatch')
      return { success: false, error: 'Address mismatch' }
    }

    // Chain ID validation (Base mainnet)
    if (siweMessage.chainId !== 8453) {
      console.error('❌ Wrong chain ID:', siweMessage.chainId)
      return { success: false, error: 'Please connect to Base network' }
    }

    // Time validation
    const now = new Date()
    if (siweMessage.expirationTime && new Date(siweMessage.expirationTime) < now) {
      console.error('❌ Message expired')
      return { success: false, error: 'Message expired, please try again' }
    }

    if (siweMessage.notBefore && new Date(siweMessage.notBefore) > now) {
      console.error('❌ Message not yet valid')
      return { success: false, error: 'Message not yet valid' }
    }

    // Verify the signature
    console.log('✍️ Verifying SIWE signature...')
    const verification = await siweMessage.verify({ 
      signature,
      domain,
      nonce: siweMessage.nonce
    })

    if (!verification.success) {
      console.error('❌ Signature verification failed:', verification.error)
      return { 
        success: false, 
        error: 'Invalid signature' 
      }
    }

    console.log('✅ SIWE signature verified successfully')

    // Check for replay attacks by validating nonce
    const nonceResult = await validateAndStoreNonce(siweMessage.nonce!, address)
    if (!nonceResult.valid) {
      return { success: false, error: 'Nonce already used - possible replay attack' }
    }

    // Get or create user profile (NEW CLEAN VERSION)
    const profileResult = await getOrCreateProfile(address.toLowerCase())
    if (!profileResult.success) {
      return profileResult
    }

    // Create secure session token
    const sessionToken = await createSecureSession(
      profileResult.profile!.id, 
      address.toLowerCase(),
      siweMessage.nonce!
    )
    
    // Set secure session cookie
    const cookieStore = await cookies()
    cookieStore.set('auth-token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
      path: '/'
    })

    // Log successful authentication
    console.log('✅ SIWE authentication completed for:', address)
    await logSecurityEvent({
      eventType: 'siwe_auth_success',
      userId: profileResult.profile!.id,
      walletAddress: address,
      details: { domain, chainId: siweMessage.chainId }
    })

    return {
      success: true,
      user: { id: profileResult.profile!.id },
      profile: profileResult.profile
    }

  } catch (error) {
    console.error('❌ SIWE verification error:', error)
    
    await logSecurityEvent({
      eventType: 'siwe_auth_error',
      userId: null,
      walletAddress: address,
      details: { 
        error: error instanceof Error ? error.message : 'Unknown error',
        domain 
      }
    })

    return { 
      success: false, 
      error: 'Authentication failed - please try again' 
    }
  }
}

/**
 * Get existing profile or create new one (CLEAN VERSION - NO FOREIGN KEYS)
 */
async function getOrCreateProfile(address: string): Promise<SiweAuthResult> {
  const supabase = await createClient()
  
  try {
    // Try to find existing profile
    const { data: existingProfile, error: findError } = await supabase
      .from('profiles')
      .select('*')
      .eq('wallet_address', address)
      .single()

    if (existingProfile && !findError) {
      console.log('✅ Found existing profile for:', address)
      
      // Update last login
      await supabase
        .from('profiles')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', existingProfile.id)
      
      return { 
        success: true, 
        profile: existingProfile 
      }
    }

    // Create new profile if not found
    console.log('👤 Creating new profile for:', address)

    const newProfile = {
      wallet_address: address,
      username: `user_${address.slice(-8)}`,
      display_name: `${address.slice(0, 6)}...${address.slice(-4)}`,
      role: 'user',
      auth_type: 'siwe',
      last_login_at: new Date().toISOString()
    }

    const { data: createdProfile, error: createError } = await supabase
      .from('profiles')
      .insert(newProfile)
      .select()
      .single()

    if (createError) {
      console.error('❌ Profile creation failed:', createError)
      return { success: false, error: 'Failed to create user profile' }
    }

    console.log('✅ Profile created successfully:', createdProfile.id)
    return {
      success: true,
      profile: createdProfile
    }

  } catch (error) {
    console.error('❌ Profile operation error:', error)
    return { success: false, error: 'Database error - please try again' }
  }
}

/**
 * Create secure JWT session token
 */
async function createSecureSession(
  profileId: string, 
  walletAddress: string,
  nonce: string
): Promise<string> {
  const sessionData = {
    profileId,
    walletAddress: walletAddress.toLowerCase(),
    type: 'siwe',
    nonce,
    timestamp: Date.now(),
    iat: Math.floor(Date.now() / 1000)
  }

  return sign(sessionData, process.env.WALLET_HASH_SECRET!, {
    expiresIn: '24h',
    issuer: 'base-app-store',
    audience: 'base-app-store-users'
  })
}

/**
 * Generate cryptographically secure nonce
 */
function generateSecureNonce(): string {
  const array = new Uint8Array(16)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2)}`
}

/**
 * Validate nonce to prevent replay attacks
 */
async function validateAndStoreNonce(
  nonce: string, 
  address: string
): Promise<{ valid: boolean; error?: string }> {
  const supabase = await createClient()
  
  try {
    // Check if nonce was already used
    const { data: existingNonce } = await supabase
      .from('auth_nonces')
      .select('id')
      .eq('nonce', nonce)
      .eq('wallet_address', address.toLowerCase())
      .single()

    if (existingNonce) {
      console.error('❌ Nonce replay attack detected:', nonce)
      return { valid: false, error: 'Nonce already used' }
    }

    // Store nonce with expiration
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
    await supabase
      .from('auth_nonces')
      .insert({
        nonce,
        wallet_address: address.toLowerCase(),
        expires_at: expiresAt.toISOString()
      })

    return { valid: true }

  } catch (error) {
    console.error('❌ Nonce validation error:', error)
    // If we can't validate nonce, err on the side of caution
    return { valid: false, error: 'Nonce validation failed' }
  }
}

/**
 * Log security events for monitoring
 */
async function logSecurityEvent(event: {
  eventType: string
  userId: string | null
  walletAddress: string
  details: any
}) {
  const supabase = await createClient()
  
  try {
    await supabase
      .from('security_events')
      .insert({
        event_type: event.eventType,
        user_id: event.userId,
        wallet_address: event.walletAddress,
        event_details: event.details
      })
  } catch (error) {
    console.warn('⚠️ Failed to log security event:', error)
    // Don't fail auth if logging fails
  }
}

/**
 * Cleanup expired nonces (called periodically)
 */
export async function cleanupExpiredNonces(): Promise<void> {
  const supabase = await createClient()
  
  try {
    await supabase
      .from('auth_nonces')
      .delete()
      .lt('expires_at', new Date().toISOString())
      
    console.log('✅ Expired nonces cleaned up')
  } catch (error) {
    console.warn('⚠️ Failed to cleanup nonces:', error)
  }
}
