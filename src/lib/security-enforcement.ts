// ===========================================
// CONDITIONAL SECURITY ENFORCEMENT SYSTEM
// ===========================================
// Only enforces advanced security when users have explicitly enabled it

import { SecuritySettings } from '@/types/security'
import { createServiceClient } from '@/lib/supabase/service'

export type SecurityLevel = 'basic' | 'standard' | 'enhanced' | 'maximum'

export interface SecurityContext {
  deviceFingerprint?: string
  userAgent?: string
  ipAddress?: string
  timestamp: number
}

export class ConditionalSecurityManager {
  private userSecuritySettings: SecuritySettings | null = null
  private serviceClient: any = null

  constructor(securitySettings?: SecuritySettings | null) {
    this.userSecuritySettings = securitySettings
    
    // Only create service client if user has advanced security enabled
    if (this.shouldEnforceAdvancedSecurity()) {
      this.serviceClient = createServiceClient()
    }
  }

  /**
   * Determines user's effective security level based on their settings
   */
  getSecurityLevel(): SecurityLevel {
    if (!this.userSecuritySettings) {
      return 'basic' // No settings = basic security only
    }

    const settings = this.userSecuritySettings

    // Maximum level: All advanced features enabled
    if (settings.two_fa_enabled && 
        settings.suspicious_activity_notifications &&
        settings.require_wallet_confirmation &&
        settings.privacy_level === 'strict') {
      return 'maximum'
    }

    // Enhanced level: Advanced features enabled
    if (settings.two_fa_enabled || 
        settings.suspicious_activity_notifications ||
        settings.require_wallet_confirmation ||
        settings.privacy_level === 'strict') {
      return 'enhanced'
    }

    // Standard level: Some security features enabled
    if (settings.security_notifications ||
        settings.login_notifications ||
        (settings.session_timeout_minutes && settings.session_timeout_minutes < 480)) {
      return 'standard'
    }

    // Basic level: Default/minimal security
    return 'basic'
  }

  /**
   * Check if user has opted into advanced security features
   */
  private shouldEnforceAdvancedSecurity(): boolean {
    const level = this.getSecurityLevel()
    return level === 'enhanced' || level === 'maximum'
  }

  /**
   * Check if user wants security monitoring
   */
  hasSecurityMonitoringEnabled(): boolean {
    return this.userSecuritySettings?.security_notifications === true ||
           this.userSecuritySettings?.suspicious_activity_notifications === true
  }

  /**
   * Check if user wants device tracking
   */
  hasDeviceTrackingEnabled(): boolean {
    return this.userSecuritySettings?.two_fa_enabled === true ||
           this.userSecuritySettings?.require_wallet_confirmation === true
  }

  /**
   * Log security event - ONLY if user has enabled security monitoring
   */
  async logSecurityEvent(eventData: {
    type: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    userId: string
    walletAddress?: string
    fingerprint?: string
    ip?: string
    userAgent?: string
    details?: any
  }): Promise<void> {
    // Skip if user hasn't enabled security monitoring
    if (!this.hasSecurityMonitoringEnabled() || !this.serviceClient) {
      console.log(`🔒 Security event skipped (user has basic security): ${eventData.type}`)
      return
    }

    try {
      await this.serviceClient.from('security_events').insert({
        event_type: eventData.type,
        severity: eventData.severity,
        client_fingerprint: eventData.fingerprint || 'unknown',
        ip_address: eventData.ip || '127.0.0.1',
        user_agent: eventData.userAgent,
        user_id: eventData.userId,
        wallet_address: eventData.walletAddress,
        device_fingerprint: eventData.fingerprint,
        details: eventData.details || {}
      })
      
      console.log(`✅ Security event logged: ${eventData.type}`)
    } catch (error) {
      console.warn('Security logging failed:', error)
    }
  }

  /**
   * Track device - ONLY if user has enabled device tracking
   */
  async trackDevice(
    userId: string, 
    fingerprint?: string, 
    userAgent?: string
  ): Promise<void> {
    // Skip if user hasn't enabled device tracking
    if (!this.hasDeviceTrackingEnabled() || !fingerprint || !this.serviceClient) {
      console.log('🔒 Device tracking skipped (user has basic security)')
      return
    }

    try {
      await this.serviceClient.rpc('upsert_device_fingerprint', {
        user_uuid: userId,
        fingerprint_value: fingerprint,
        user_agent_value: userAgent
      })
      
      console.log('✅ Device tracked')
    } catch (error) {
      console.warn('Device tracking failed:', error)
    }
  }

  /**
   * Check if client is blocked - ONLY for users with threat detection enabled
   */
  async isClientBlocked(fingerprint: string): Promise<boolean> {
    // Skip threat detection for basic users
    if (!this.shouldEnforceAdvancedSecurity() || !this.serviceClient) {
      console.log('🔒 Threat detection skipped (user has basic security)')
      return false
    }

    try {
      const { data } = await this.serviceClient.rpc('is_client_blocked', {
        fingerprint
      })
      return data || false
    } catch (error) {
      console.warn('Threat check failed:', error)
      return false
    }
  }

  /**
   * Validate session timeout based on user preferences
   */
  isSessionValid(sessionTimestamp: number): boolean {
    if (!this.userSecuritySettings) {
      return true // Basic users have no session restrictions
    }

    const timeoutMinutes = this.userSecuritySettings.session_timeout_minutes || 1440 // 24 hours default
    const timeoutMs = timeoutMinutes * 60 * 1000
    const sessionAge = Date.now() - sessionTimestamp

    return sessionAge < timeoutMs
  }

  /**
   * Check if action requires wallet confirmation based on user settings
   */
  requiresWalletConfirmation(action: string): boolean {
    if (!this.userSecuritySettings?.require_wallet_confirmation) {
      return false // User hasn't enabled wallet confirmation
    }

    // Define sensitive actions that require confirmation for enhanced users
    const sensitiveActions = [
      'app_purchase',
      'app_publish',
      'settings_change',
      'wallet_disconnect',
      'data_export'
    ]

    return sensitiveActions.includes(action)
  }
}
