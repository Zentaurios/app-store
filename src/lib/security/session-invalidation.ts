// ===========================================
// SESSION INVALIDATION SERVICE
// ===========================================

export interface SecuritySettings {
  deviceFingerprinting: boolean
  enhancedMessaging: boolean
  autoSessionInvalidation: boolean
  suspiciousActivityAlerts: boolean
}

export class SessionInvalidationService {
  private static readonly THREAT_THRESHOLD = 75 // Risk score threshold
  private static readonly MAX_FAILED_ATTEMPTS = 3
  private static readonly SUSPICIOUS_PATTERNS = [
    'multiple_device_login',
    'location_anomaly',
    'fingerprint_mismatch',
    'suspicious_activity'
  ]

  /**
   * Check if session should be invalidated based on risk score
   */
  static async shouldInvalidateSession(
    userId: string, 
    riskScore: number, 
    pattern?: string
  ): Promise<boolean> {
    try {
      // Check user's security settings
      const settings = this.getUserSecuritySettings(userId)
      if (!settings.autoSessionInvalidation) {
        return false // User has disabled auto-invalidation
      }

      // Check risk threshold
      if (riskScore >= this.THREAT_THRESHOLD) {
        console.warn(`High risk score detected for user ${userId}: ${riskScore}`)
        return true
      }

      // Check suspicious patterns
      if (pattern && this.SUSPICIOUS_PATTERNS.includes(pattern)) {
        console.warn(`Suspicious pattern detected for user ${userId}: ${pattern}`)
        return true
      }

      // Check failed attempts
      const failedAttempts = await this.getFailedAttempts(userId)
      if (failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
        console.warn(`Too many failed attempts for user ${userId}: ${failedAttempts}`)
        return true
      }

      return false
    } catch (error) {
      console.error('Session invalidation check failed:', error)
      return false // Fail safely
    }
  }

  /**
   * Invalidate user session
   */
  static async invalidateSession(userId: string, reason: string): Promise<boolean> {
    try {
      // This would integrate with your enhanced server action
      const response = await fetch('/api/auth/invalidate-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, reason })
      })

      if (response.ok) {
        // Show user notification
        this.notifySessionInvalidation(reason)
        
        // Redirect to login
        window.location.href = '/auth/login?reason=security'
        return true
      }

      return false
    } catch (error) {
      console.error('Session invalidation failed:', error)
      return false
    }
  }

  private static getUserSecuritySettings(userId: string): SecuritySettings {
    try {
      const saved = localStorage.getItem('security_settings')
      return saved ? JSON.parse(saved) : {
        deviceFingerprinting: false,
        enhancedMessaging: true,
        autoSessionInvalidation: false,
        suspiciousActivityAlerts: true
      }
    } catch {
      return {
        deviceFingerprinting: false,
        enhancedMessaging: true,
        autoSessionInvalidation: false,
        suspiciousActivityAlerts: true
      }
    }
  }

  private static async getFailedAttempts(userId: string): Promise<number> {
    try {
      const attempts = localStorage.getItem(`failed_attempts_${userId}`)
      return attempts ? parseInt(attempts) : 0
    } catch {
      return 0
    }
  }

  private static notifySessionInvalidation(reason: string) {
    // This would show a toast or modal to the user
    console.log(`Session invalidated due to: ${reason}`)
  }
}