'use server'

import { verifyMessage } from 'viem'
import { cookies } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'

export interface EnhancedAuthResult {
  user: any
  profile: any
  session: any
  securityWarnings?: string[]
  error?: string
}

// Legacy compatibility interface
export interface WalletAuthResult {
  user: any
  profile: any
  session: any
  error?: string
}

export interface SecurityContext {
  deviceFingerprint?: string
  enhancedMessaging?: boolean
  userAgent?: string
  ipAddress?: string
  timestamp: number
}

/**
 * Enhanced wallet authentication with progressive security features
 */
export async function authenticateWalletEnhanced(
  address: string,
  signature: string,
  message: string,
  securityContext: SecurityContext
): Promise<EnhancedAuthResult> {
  console.log('🔐 Enhanced wallet authentication started for:', address)
  
  try {
    const warnings: string[] = []

    // 1. Enhanced message validation
    const messageValidation = validateEnhancedMessage(message, address, securityContext)
    if (!messageValidation.valid) {
      return { 
        user: null, 
        profile: null, 
        session: null, 
        error: messageValidation.error 
      }
    }
    warnings.push(...messageValidation.warnings)

    // 2. Verify the signature
    console.log('✍️ Verifying enhanced signature...')
    const isValid = await verifyMessage({
      address: address as `0x${string}`,
      message,
      signature: signature as `0x${string}`,
    })

    if (!isValid) {
      await logSecurityEvent({
        event_type: 'authentication_failure',
        user_id: null,
        wallet_address: address,
        details: { reason: 'invalid_signature', enhanced: true },
        security_context: securityContext
      })
      return { user: null, profile: null, session: null, error: 'Invalid signature' }
    }

    // 3. Check for existing profile with device tracking
    const supabase = createServiceClient()
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*, security_devices(*)')
      .eq('wallet_address', address.toLowerCase())
      .single()

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Profile lookup error:', profileError)
      return { user: null, profile: null, session: null, error: 'Database error' }
    }

    let authResult: EnhancedAuthResult

    if (existingProfile) {
      // 4a. Existing user - check device fingerprint if enabled
      authResult = await authenticateExistingUser(existingProfile, securityContext)
    } else {
      // 4b. New user - create with enhanced security
      authResult = await createNewUserEnhanced(address, securityContext)
    }

    // 5. Log successful authentication
    if (authResult.user) {
      await logSecurityEvent({
        event_type: 'authentication_success',
        user_id: authResult.user.id,
        wallet_address: address,
        details: { enhanced: true, warnings: warnings.length },
        security_context: securityContext
      })
    }

    return {
      ...authResult,
      securityWarnings: warnings.length > 0 ? warnings : undefined
    }

  } catch (error) {
    console.error('Enhanced wallet authentication error:', error)
    
    await logSecurityEvent({
      event_type: 'authentication_error',
      user_id: null,
      wallet_address: address,
      details: { error: error instanceof Error ? error.message : 'Unknown error' },
      security_context: securityContext
    })

    return { 
      user: null, 
      profile: null, 
      session: null,
      error: 'Authentication failed' 
    }
  }
}

/**
 * Validate enhanced message format and security
 */
function validateEnhancedMessage(
  message: string, 
  address: string, 
  context: SecurityContext
): { valid: boolean; error?: string; warnings: string[] } {
  const warnings: string[] = []

  try {
    // Check for enhanced message format indicators
    const hasEnhancedFormat = message.includes('🌐 Domain:') && 
                             message.includes('⏰ Timestamp:') && 
                             message.includes('🎲 Nonce:')

    if (!hasEnhancedFormat && context.enhancedMessaging) {
      return { 
        valid: false, 
        error: 'Enhanced messaging enabled but message format is legacy',
        warnings 
      }
    }

    if (hasEnhancedFormat) {
      // Extract and validate domain
      const domainMatch = message.match(/🌐 Domain: (.+)/)
      if (domainMatch) {
        const domain = domainMatch[1].trim()
        if (!isValidDomain(domain)) {
          return { 
            valid: false, 
            error: 'Invalid domain in message',
            warnings 
          }
        }
      }

      // Extract and validate timestamp
      const timestampMatch = message.match(/⏰ Timestamp: (\d+)/)
      if (timestampMatch) {
        const messageTimestamp = parseInt(timestampMatch[1])
        const age = Date.now() - messageTimestamp
        
        if (age > 300000) { // 5 minutes
          return { 
            valid: false, 
            error: 'Message too old',
            warnings 
          }
        }
        
        if (age > 60000) { // 1 minute
          warnings.push('Message is older than recommended')
        }
      }

      // Check device fingerprint if provided
      const deviceMatch = message.match(/🖥️ Device: (.+)/)
      if (deviceMatch && context.deviceFingerprint) {
        const messageFingerprint = deviceMatch[1].trim()
        if (!messageFingerprint.startsWith(context.deviceFingerprint.substring(0, 16))) {
          warnings.push('Device fingerprint mismatch detected')
        }
      }
    }

    // Validate wallet address in message
    if (!message.includes(address)) {
      return { 
        valid: false, 
        error: 'Wallet address not found in message',
        warnings 
      }
    }

    return { valid: true, warnings }

  } catch (error) {
    return { 
      valid: false, 
      error: 'Message validation failed',
      warnings 
    }
  }
}

/**
 * Validate domain against allowed list
 */
function isValidDomain(domain: string): boolean {
  const allowedDomains = [
    'localhost',
    'app-store.base.org',
    // Add your production domains
  ]
  
  return allowedDomains.includes(domain) || 
         domain.endsWith('.vercel.app') ||
         /^localhost:\d+$/.test(domain)
}

/**
 * Authenticate existing user with device tracking
 */
async function authenticateExistingUser(
  profile: any, 
  context: SecurityContext
): Promise<EnhancedAuthResult> {
  try {
    const supabase = createServiceClient()
    const warnings: string[] = []

    // Check device fingerprint if provided
    if (context.deviceFingerprint && profile.security_devices) {
      const knownDevice = profile.security_devices.find((device: any) => 
        device.fingerprint === context.deviceFingerprint
      )

      if (!knownDevice) {
        warnings.push('New device detected')
        
        // Add new device to known devices
        await supabase
          .from('security_devices')
          .insert({
            user_id: profile.id,
            fingerprint: context.deviceFingerprint,
            first_seen: new Date().toISOString(),
            last_seen: new Date().toISOString(),
            user_agent: context.userAgent || '',
            trusted: false // Require manual verification for new devices
          })
      } else {
        // Update last seen for known device
        await supabase
          .from('security_devices')
          .update({ 
            last_seen: new Date().toISOString(),
            user_agent: context.userAgent || ''
          })
          .eq('id', knownDevice.id)
      }
    }

    // Create session for existing user
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: `${profile.wallet_address}@wallet.local`,
      options: {
        redirectTo: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      }
    })

    if (error || !data.user) {
      console.error('Session creation error:', error)
      return { 
        user: null, 
        profile: null, 
        session: null, 
        error: 'Failed to create session',
        securityWarnings: warnings
      }
    }

    return {
      user: data.user,
      profile,
      session: null,
      securityWarnings: warnings
    }

  } catch (error) {
    console.error('Existing user authentication error:', error)
    return { 
      user: null, 
      profile: null, 
      session: null, 
      error: 'Authentication failed' 
    }
  }
}

/**
 * Create new user with enhanced security tracking
 */
async function createNewUserEnhanced(
  address: string, 
  context: SecurityContext
): Promise<EnhancedAuthResult> {
  try {
    const supabase = createServiceClient()
    // Create Supabase auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: `${address.toLowerCase()}@wallet.local`,
      email_confirm: true,
      user_metadata: {
        wallet_address: address.toLowerCase(),
        auth_type: 'wallet_enhanced',
        device_fingerprint: context.deviceFingerprint,
        created_with_enhanced_security: true
      }
    })

    if (authError || !authData.user) {
      console.error('Auth user creation error:', authError)
      return { user: null, profile: null, session: null, error: 'Failed to create auth user' }
    }

    // Create profile
    const profileData = {
      id: authData.user.id,
      wallet_address: address.toLowerCase(),
      username: `user_${address.slice(-6)}`,
      display_name: `User ${address.slice(0, 6)}...${address.slice(-4)}`,
      role: 'user',
      security_level: context.enhancedMessaging ? 'enhanced' : 'standard',
      created_at: new Date().toISOString(),
    }

    const { data: newProfile, error: createError } = await supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single()

    if (createError) {
      await supabase.auth.admin.deleteUser(authData.user.id)
      console.error('Profile creation error:', createError)
      return { user: null, profile: null, session: null, error: 'Failed to create profile' }
    }

    // Add initial device fingerprint if provided
    if (context.deviceFingerprint) {
      try {
        await supabase
          .from('security_devices')
          .insert({
            user_id: authData.user.id,
            fingerprint: context.deviceFingerprint,
            first_seen: new Date().toISOString(),
            last_seen: new Date().toISOString(),
            user_agent: context.userAgent || '',
            trusted: true // First device is automatically trusted
          })
      } catch (deviceError) {
        console.warn('Failed to insert device fingerprint:', deviceError)
        // Continue without device tracking
      }
    }

    return {
      user: authData.user,
      profile: newProfile,
      session: null,
      securityWarnings: []
    }

  } catch (error) {
    console.error('Enhanced user creation error:', error)
    return { user: null, profile: null, session: null, error: 'User creation failed' }
  }
}

/**
 * Log security events for monitoring
 */
async function logSecurityEvent(event: {
  event_type: string
  user_id: string | null
  wallet_address?: string
  details: any
  security_context: SecurityContext
}) {
  try {
    const supabase = createServiceClient()
    await supabase
      .from('security_events')
      .insert({
        event_type: event.event_type,
        user_id: event.user_id,
        wallet_address: event.wallet_address,
        ip_address: event.security_context.ipAddress,
        user_agent: event.security_context.userAgent,
        device_fingerprint: event.security_context.deviceFingerprint,
        event_details: event.details,
        created_at: new Date().toISOString()
      })
  } catch (error) {
    console.warn('Failed to log security event:', error)
    // Continue without security logging
  }
}

/**
 * Invalidate user session (for auto-invalidation feature)
 */
export async function invalidateUserSession(
  userId: string, 
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createServiceClient()
    // Sign out user globally
    const { error } = await supabase.auth.admin.signOut(userId, 'global')
    
    if (error) {
      return { success: false, error: 'Failed to invalidate session' }
    }

    // Log invalidation event
    await logSecurityEvent({
      event_type: 'session_invalidated',
      user_id: userId,
      details: { reason, automatic: true },
      security_context: { timestamp: Date.now() }
    })

    return { success: true }

  } catch (error) {
    console.error('Session invalidation error:', error)
    return { success: false, error: 'Invalidation failed' }
  }
}

/**
 * Get user's security devices
 */
export async function getUserSecurityDevices(userId: string) {
  try {
    const supabase = createServiceClient()
    const { data, error } = await supabase
      .from('security_devices')
      .select('*')
      .eq('user_id', userId)
      .order('last_seen', { ascending: false })

    if (error) throw error

    return { devices: data, error: null }
  } catch (error) {
    console.warn('Failed to fetch security devices:', error)
    return { devices: [], error: 'Failed to fetch devices' }
  }
}

/**
 * Trust/untrust a device
 */
export async function updateDeviceTrust(
  deviceId: string, 
  trusted: boolean,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createServiceClient()
    const { error } = await supabase
      .from('security_devices')
      .update({ trusted, updated_at: new Date().toISOString() })
      .eq('id', deviceId)
      .eq('user_id', userId) // Ensure user owns the device

    if (error) throw error

    return { success: true }
  } catch (error) {
    return { success: false, error: 'Failed to update device trust' }
  }
}

/**
 * Legacy wallet authentication (backwards compatibility)
 */
export async function authenticateWallet(
  address: string,
  signature: string,
  message: string
): Promise<EnhancedAuthResult> {
  // Use enhanced auth with minimal security context for legacy calls
  return await authenticateWalletEnhanced(address, signature, message, {
    enhancedMessaging: false,
    timestamp: Date.now()
  })
}

/**
 * Get profile by wallet address (backwards compatibility)
 */
export async function getProfileByWallet(address: string): Promise<{ user: any; profile: any; session: any }> {
  try {
    const supabase = createServiceClient()
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('wallet_address', address.toLowerCase())
      .single()

    if (error) {
      return { user: null, profile: null, session: null }
    }

    // Get the associated auth user
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(profile.id)
    
    if (authError) {
      return { user: null, profile, session: null }
    }

    return {
      user: authUser.user,
      profile,
      session: null
    }
  } catch (error) {
    return { user: null, profile: null, session: null }
  }
}