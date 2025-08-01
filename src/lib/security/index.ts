// Main security module - fortress-level security orchestrator
import { RequestValidator } from './validator'
import { RateLimiter } from './rate-limiter'
import { IntrusionDetector } from './intrusion-detection'
import { RequestSigner } from './request-signing'
import { SecurityMonitor } from './monitor'
import { SecurityConfig, ClientFingerprint, SecurityEvent } from './types'

/**
 * Fortress Security System - Main orchestrator for all security modules
 */
export class FortressSecurity {
  private static isInitialized = false
  private static config: SecurityConfig

  /**
   * Initialize the fortress security system
   */
  static async initialize(config?: Partial<SecurityConfig>) {
    if (this.isInitialized) {
      return
    }

    this.config = {
      rateLimiting: {
        general: {
          windowMs: 15 * 60 * 1000, // 15 minutes
          maxRequests: 100,
          skipSuccessfulRequests: false,
          skipFailedRequests: false,
        },
        auth: {
          windowMs: 15 * 60 * 1000, // 15 minutes
          maxRequests: 5,
          skipSuccessfulRequests: true,
          skipFailedRequests: false,
        },
        highRisk: {
          windowMs: 15 * 60 * 1000, // 15 minutes
          maxRequests: 10,
          skipSuccessfulRequests: false,
          skipFailedRequests: false,
        }
      },
      intrusion: {
        enabled: true,
        blockThreshold: 0.8,
        patterns: {
          sql: [
            /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
            /('|(\\x27)|(\\x2D\\x2D)|(%27)|(%2D%2D))/gi,
          ],
          xss: [
            /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
            /javascript:/gi,
            /on\w+\s*=/gi,
          ],
          pathTraversal: [
            /\.\.[\/\\]/g,
            /%2e%2e%2f/gi,
          ],
          commandInjection: [
            /[;&|`$(){}[\]]/g,
            /%3B|%26|%7C|%60|%24|%28|%29|%7B|%7D|%5B|%5D/gi,
          ]
        }
      },
      monitoring: {
        enabled: true,
        logLevel: 'warn',
        alertThresholds: {
          criticalEvents: 5,
          suspiciousActivities: 10,
          responseTime: 5000
        }
      },
      requestSigning: {
        enabled: true,
        endpoints: [
          '/api/auth/wallet',
          '/api/apps/create',
          '/api/apps/upload',
          '/api/admin/',
          '/api/payments/'
        ],
        secretKey: process.env.REQUEST_SIGNING_SECRET || 'fallback-secret-key',
        toleranceMs: 300000 // 5 minutes
      },
      ...config
    }

    // Initialize subsystems
    await RateLimiter.initializeRedis()
    await SecurityMonitor.initialize()

    this.isInitialized = true
    console.log('🏰 Fortress Security System initialized')
  }

  /**
   * Comprehensive security check for incoming requests
   */
  static async validateRequest(request: Request, body?: any): Promise<{
    allowed: boolean
    fingerprint: ClientFingerprint
    errors: string[]
    headers: Record<string, string>
    riskScore: number
  }> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    const errors: string[] = []
    let headers: Record<string, string> = {}
    let riskScore = 0

    // Phase 1: Generate client fingerprint
    const fingerprint = RequestValidator.generateClientFingerprint(request as any)
    riskScore += fingerprint.riskScore

    try {
      // Phase 2: Check if client is blocked
      const isBlocked = await RateLimiter.isBlocked(fingerprint)
      if (isBlocked) {
        errors.push('Client is blocked')
        await this.logSecurityEvent({
          event_type: 'intrusion_attempt',
          severity: 'high',
          client_fingerprint: fingerprint.hash,
          ip_address: fingerprint.ip,
          user_agent: fingerprint.userAgent,
          details: { reason: 'client_blocked' }
        })
        return {
          allowed: false,
          fingerprint,
          errors,
          headers: { 'X-Block-Reason': 'Client blocked' },
          riskScore: 100
        }
      }

      // Phase 3: Intrusion detection
      if (this.config.intrusion.enabled) {
        const intrusionResult = IntrusionDetector.analyzeRequest(request as any, body)
        if (intrusionResult.isThreat && intrusionResult.confidence >= this.config.intrusion.blockThreshold) {
          errors.push(`Intrusion detected: ${intrusionResult.threatType}`)
          riskScore += 50

          await this.logSecurityEvent({
            event_type: 'intrusion_attempt',
            severity: intrusionResult.confidence >= 0.9 ? 'critical' : 'high',
            client_fingerprint: fingerprint.hash,
            ip_address: fingerprint.ip,
            user_agent: fingerprint.userAgent,
            details: {
              threat_type: intrusionResult.threatType,
              confidence: intrusionResult.confidence,
              blocked_patterns: intrusionResult.blockedPatterns
            }
          })

          // Block client for high-confidence threats
          if (intrusionResult.confidence >= 0.9) {
            await RateLimiter.blockClient(fingerprint, 60000) // 1 minute
          }

          return {
            allowed: false,
            fingerprint,
            errors,
            headers: { 'X-Threat-Type': intrusionResult.threatType || 'unknown' },
            riskScore
          }
        }
      }

      // Phase 4: Rate limiting
      const url = new URL(request.url)
      const endpoint = this.getEndpointCategory(url.pathname)
      const rateLimitResult = await RateLimiter.checkRateLimit(fingerprint, endpoint)

      if (!rateLimitResult.allowed) {
        errors.push('Rate limit exceeded')
        await SecurityMonitor.logRateLimitEvent(fingerprint, endpoint, rateLimitResult.remaining)
        
        headers = {
          ...headers,
          ...RateLimiter.getRateLimitHeaders(rateLimitResult)
        }

        return {
          allowed: false,
          fingerprint,
          errors,
          headers,
          riskScore
        }
      }

      // Add rate limit headers to successful responses
      headers = {
        ...headers,
        ...RateLimiter.getRateLimitHeaders(rateLimitResult)
      }

      // Phase 5: Request validation
      const validationResult = RequestValidator.validateRequest(request as any, body)
      if (!validationResult.isValid) {
        errors.push(...validationResult.errors)
        riskScore += validationResult.riskScore

        await SecurityMonitor.logValidationError(fingerprint, validationResult.errors, url.pathname)

        return {
          allowed: false,
          fingerprint,
          errors,
          headers,
          riskScore
        }
      }

      // Phase 6: Request signing validation (for sensitive endpoints)
      if (this.config.requestSigning.enabled) {
        const signingResult = await RequestSigner.verifyMiddleware(request as any, body)
        if (signingResult.shouldVerify && !signingResult.isValid) {
          errors.push('Invalid request signature')
          
          await this.logSecurityEvent({
            event_type: 'authentication_failure',
            severity: 'high',
            client_fingerprint: fingerprint.hash,
            ip_address: fingerprint.ip,
            user_agent: fingerprint.userAgent,
            details: {
              reason: 'invalid_signature',
              error: signingResult.error
            }
          })

          return {
            allowed: false,
            fingerprint,
            errors,
            headers: { ...headers, ...signingResult.headers },
            riskScore
          }
        }
      }

      // All checks passed
      return {
        allowed: true,
        fingerprint,
        errors: [],
        headers,
        riskScore
      }

    } catch (error) {
      console.error('Security validation error:', error)
      
      await this.logSecurityEvent({
        event_type: 'suspicious_activity',
        severity: 'medium',
        client_fingerprint: fingerprint.hash,
        ip_address: fingerprint.ip,
        user_agent: fingerprint.userAgent,
        details: {
          error: 'security_validation_error',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      })

      // Fail safely - allow request with warning
      return {
        allowed: true,
        fingerprint,
        errors: ['Security validation error'],
        headers: { 'X-Security-Warning': 'Validation error occurred' },
        riskScore
      }
    }
  }

  /**
   * Get endpoint category for rate limiting
   */
  private static getEndpointCategory(pathname: string): string {
    if (pathname.startsWith('/api/auth/')) return 'auth'
    if (pathname.startsWith('/api/admin/')) return 'admin'
    if (pathname.startsWith('/api/apps/upload')) return 'upload'
    if (pathname.startsWith('/api/apps/create')) return 'create'
    if (pathname.startsWith('/api/payments/')) return 'payments'
    if (pathname.startsWith('/api/')) return 'api'
    return 'general'
  }

  /**
   * Log security event
   */
  private static async logSecurityEvent(event: SecurityEvent) {
    if (this.config.monitoring.enabled) {
      await SecurityMonitor.logSecurityEvent(event)
    }
  }

  /**
   * Get security dashboard data
   */
  static async getSecurityDashboard(timeRange: '1h' | '24h' | '7d' = '24h') {
    return SecurityMonitor.getDashboardData(timeRange)
  }

  /**
   * Get security metrics
   */
  static async getSecurityMetrics(hours: number = 24) {
    return SecurityMonitor.getSecurityMetrics(hours)
  }

  /**
   * Block a client manually (admin function)
   */
  static async blockClient(fingerprint: ClientFingerprint, durationMs: number = 60000, reason: string = 'Manual block') {
    await RateLimiter.blockClient(fingerprint, durationMs)
    
    await this.logSecurityEvent({
      event_type: 'suspicious_activity',
      severity: 'medium',
      client_fingerprint: fingerprint.hash,
      ip_address: fingerprint.ip,
      user_agent: fingerprint.userAgent,
      details: { reason: 'manual_block', admin_reason: reason }
    })
  }

  /**
   * Unblock a client (admin function)
   */
  static async unblockClient(fingerprintHash: string) {
    const fingerprint = { hash: fingerprintHash } as ClientFingerprint
    await RateLimiter.resetRateLimit(fingerprint)
    
    await this.logSecurityEvent({
      event_type: 'suspicious_activity',
      severity: 'low',
      client_fingerprint: fingerprintHash,
      ip_address: 'admin',
      user_agent: 'admin-console',
      details: { reason: 'manual_unblock' }
    })
  }

  /**
   * Health check for security system
   */
  static getSystemHealth() {
    return {
      isInitialized: this.isInitialized,
      config: this.config,
      monitor: SecurityMonitor.getSystemHealth(),
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Update security configuration
   */
  static updateConfig(newConfig: Partial<SecurityConfig>) {
    this.config = { ...this.config, ...newConfig }
    console.log('🔒 Security configuration updated')
  }

  /**
   * Emergency shutdown - disable all security features
   */
  static emergencyShutdown() {
    this.config.intrusion.enabled = false
    this.config.requestSigning.enabled = false
    this.config.monitoring.enabled = false
    
    console.warn('🚨 EMERGENCY: Security features disabled')
    
    this.logSecurityEvent({
      event_type: 'suspicious_activity',
      severity: 'critical',
      client_fingerprint: 'system',
      ip_address: 'system',
      user_agent: 'emergency-shutdown',
      details: { reason: 'emergency_shutdown', timestamp: new Date().toISOString() }
    })
  }
}

// Export individual modules for direct access if needed
export {
  RequestValidator,
  RateLimiter,
  IntrusionDetector,
  RequestSigner,
  SecurityMonitor
}

// Export types
export * from './types'
