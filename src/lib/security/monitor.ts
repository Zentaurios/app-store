import { createClient } from '@supabase/supabase-js'
import { SecurityEvent, PerformanceEvent, ClientFingerprint } from './types'

/**
 * Security event logging and real-time monitoring system
 */
export class SecurityMonitor {
  private static supabaseClient: any = null
  private static eventQueue: SecurityEvent[] = []
  private static performanceQueue: PerformanceEvent[] = []
  private static readonly BATCH_SIZE = 10
  private static readonly FLUSH_INTERVAL = 5000 // 5 seconds

  // Alert thresholds
  private static readonly ALERT_THRESHOLDS = {
    criticalEvents: 5, // per 5 minutes
    suspiciousActivities: 10, // per 15 minutes
    responseTime: 5000, // 5 seconds
    errorRate: 0.1, // 10%
  }

  private static alertCounts: Map<string, { count: number; resetTime: number }> = new Map()

  /**
   * Initialize monitoring system
   */
  static async initialize() {
    try {
      // Initialize Supabase client for logging
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        this.supabaseClient = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY
        )
      }

      // Start periodic flush
      this.startPeriodicFlush()
      
      console.log('Security monitor initialized')
    } catch (error) {
      console.error('Failed to initialize security monitor:', error)
    }
  }

  /**
   * Log security event
   */
  static async logSecurityEvent(event: SecurityEvent): Promise<void> {
    const securityEvent: SecurityEvent = {
      ...event,
      timestamp: new Date().toISOString()
    }

    // Add to queue for batch processing
    this.eventQueue.push(securityEvent)

    // Log immediately for critical events
    if (event.severity === 'critical') {
      await this.flushSecurityEvents()
      await this.checkForAlerts('critical')
    }

    // Check if batch size reached
    if (this.eventQueue.length >= this.BATCH_SIZE) {
      await this.flushSecurityEvents()
    }

    // Console logging for development
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[SECURITY] ${event.severity.toUpperCase()}: ${event.event_type}`, {
        client: event.client_fingerprint,
        ip: event.ip_address,
        details: event.details
      })
    }
  }

  /**
   * Log performance event
   */
  static async logPerformanceEvent(event: PerformanceEvent): Promise<void> {
    const performanceEvent: PerformanceEvent = {
      ...event,
      timestamp: new Date().toISOString()
    }

    this.performanceQueue.push(performanceEvent)

    // Check for performance alerts
    if (event.response_time_ms > this.ALERT_THRESHOLDS.responseTime) {
      await this.logSecurityEvent({
        event_type: 'suspicious_activity',
        severity: 'medium',
        client_fingerprint: event.client_fingerprint,
        ip_address: event.ip_address,
        user_agent: 'performance-monitor',
        details: {
          type: 'slow_response',
          endpoint: event.endpoint,
          response_time: event.response_time_ms,
          threshold: this.ALERT_THRESHOLDS.responseTime
        }
      })
    }

    // Flush performance events less frequently
    if (this.performanceQueue.length >= this.BATCH_SIZE * 2) {
      await this.flushPerformanceEvents()
    }
  }

  /**
   * Flush security events to database
   */
  private static async flushSecurityEvents(): Promise<void> {
    if (this.eventQueue.length === 0) return

    try {
      if (this.supabaseClient) {
        const events = [...this.eventQueue]
        this.eventQueue = []

        const { error } = await this.supabaseClient
          .from('security_events')
          .insert(events)

        if (error) {
          console.error('Failed to insert security events:', error)
          // Re-add events to queue for retry
          this.eventQueue.unshift(...events)
        }
      } else {
        // Fallback: log to console in development
        console.log('Security events (no database):', this.eventQueue)
        this.eventQueue = []
      }
    } catch (error) {
      console.error('Error flushing security events:', error)
    }
  }

  /**
   * Flush performance events to database
   */
  private static async flushPerformanceEvents(): Promise<void> {
    if (this.performanceQueue.length === 0) return

    try {
      if (this.supabaseClient) {
        const events = [...this.performanceQueue]
        this.performanceQueue = []

        const { error } = await this.supabaseClient
          .from('performance_events')
          .insert(events)

        if (error) {
          console.error('Failed to insert performance events:', error)
          // Re-add events to queue for retry
          this.performanceQueue.unshift(...events)
        }
      } else {
        // Fallback: log to console in development
        console.log('Performance events (no database):', this.performanceQueue)
        this.performanceQueue = []
      }
    } catch (error) {
      console.error('Error flushing performance events:', error)
    }
  }

  /**
   * Start periodic flush timer
   */
  private static startPeriodicFlush(): void {
    setInterval(async () => {
      await this.flushSecurityEvents()
      await this.flushPerformanceEvents()
    }, this.FLUSH_INTERVAL)
  }

  /**
   * Check for alert conditions
   */
  private static async checkForAlerts(eventType: string): Promise<void> {
    const now = Date.now()
    const alertKey = `${eventType}_alert`
    const currentAlert = this.alertCounts.get(alertKey)

    if (!currentAlert || now > currentAlert.resetTime) {
      this.alertCounts.set(alertKey, {
        count: 1,
        resetTime: now + (5 * 60 * 1000) // 5 minutes
      })
    } else {
      currentAlert.count++
      
      if (currentAlert.count >= this.ALERT_THRESHOLDS.criticalEvents) {
        await this.triggerAlert(eventType, currentAlert.count)
      }
    }
  }

  /**
   * Trigger security alert
   */
  private static async triggerAlert(eventType: string, count: number): Promise<void> {
    const alert = {
      type: 'SECURITY_ALERT',
      severity: 'critical' as const,
      message: `High frequency of ${eventType} events detected`,
      count,
      timestamp: new Date().toISOString()
    }

    // Log alert as security event
    await this.logSecurityEvent({
      event_type: 'suspicious_activity',
      severity: 'critical',
      client_fingerprint: 'system',
      ip_address: 'system',
      user_agent: 'security-monitor',
      details: alert
    })

    // In production, send notifications (email, Slack, etc.)
    console.error('[SECURITY ALERT]', alert)
  }

  /**
   * Get security dashboard data
   */
  static async getDashboardData(timeRange: '1h' | '24h' | '7d' = '24h'): Promise<{
    securityEvents: any[]
    performanceMetrics: any[]
    topThreats: any[]
    alertSummary: any[]
  }> {
    if (!this.supabaseClient) {
      return {
        securityEvents: [],
        performanceMetrics: [],
        topThreats: [],
        alertSummary: []
      }
    }

    try {
      const timeRangeHours = {
        '1h': 1,
        '24h': 24,
        '7d': 168
      }[timeRange]

      const cutoffTime = new Date(Date.now() - timeRangeHours * 60 * 60 * 1000).toISOString()

      // Get security events
      const { data: securityEvents } = await this.supabaseClient
        .from('security_events')
        .select('*')
        .gte('timestamp', cutoffTime)
        .order('timestamp', { ascending: false })
        .limit(100)

      // Get performance metrics
      const { data: performanceMetrics } = await this.supabaseClient
        .from('performance_events')
        .select('*')
        .gte('timestamp', cutoffTime)
        .order('timestamp', { ascending: false })
        .limit(100)

      // Aggregate top threats
      const { data: topThreats } = await this.supabaseClient
        .from('security_events')
        .select('ip_address, event_type, count(*)')
        .gte('timestamp', cutoffTime)
        .not('severity', 'eq', 'low')
        .group('ip_address, event_type')
        .order('count', { ascending: false })
        .limit(10)

      // Get alert summary
      const { data: alertSummary } = await this.supabaseClient
        .from('security_events')
        .select('severity, count(*)')
        .gte('timestamp', cutoffTime)
        .group('severity')
        .order('count', { ascending: false })

      return {
        securityEvents: securityEvents || [],
        performanceMetrics: performanceMetrics || [],
        topThreats: topThreats || [],
        alertSummary: alertSummary || []
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      return {
        securityEvents: [],
        performanceMetrics: [],
        topThreats: [],
        alertSummary: []
      }
    }
  }

  /**
   * Log authentication event
   */
  static async logAuthEvent(
    fingerprint: ClientFingerprint,
    success: boolean,
    walletAddress?: string,
    details?: any
  ): Promise<void> {
    await this.logSecurityEvent({
      event_type: success ? 'authentication_failure' : 'authentication_failure',
      severity: success ? 'low' : 'medium',
      client_fingerprint: fingerprint.hash,
      ip_address: fingerprint.ip,
      user_agent: fingerprint.userAgent,
      details: {
        success,
        wallet_address: walletAddress,
        risk_score: fingerprint.riskScore,
        ...details
      }
    })
  }

  /**
   * Log rate limit event
   */
  static async logRateLimitEvent(
    fingerprint: ClientFingerprint,
    endpoint: string,
    remaining: number
  ): Promise<void> {
    await this.logSecurityEvent({
      event_type: 'rate_limit_exceeded',
      severity: remaining === 0 ? 'high' : 'medium',
      client_fingerprint: fingerprint.hash,
      ip_address: fingerprint.ip,
      user_agent: fingerprint.userAgent,
      details: {
        endpoint,
        remaining,
        risk_score: fingerprint.riskScore
      }
    })
  }

  /**
   * Log validation error
   */
  static async logValidationError(
    fingerprint: ClientFingerprint,
    errors: string[],
    endpoint: string
  ): Promise<void> {
    await this.logSecurityEvent({
      event_type: 'validation_error',
      severity: 'medium',
      client_fingerprint: fingerprint.hash,
      ip_address: fingerprint.ip,
      user_agent: fingerprint.userAgent,
      details: {
        errors,
        endpoint,
        risk_score: fingerprint.riskScore
      }
    })
  }

  /**
   * Get security metrics
   */
  static async getSecurityMetrics(hours: number = 24): Promise<{
    totalEvents: number
    criticalEvents: number
    blockedRequests: number
    averageResponseTime: number
    topAttackers: Array<{ ip: string; count: number }>
  }> {
    if (!this.supabaseClient) {
      return {
        totalEvents: 0,
        criticalEvents: 0,
        blockedRequests: 0,
        averageResponseTime: 0,
        topAttackers: []
      }
    }

    try {
      const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

      // Get event counts
      const { count: totalEvents } = await this.supabaseClient
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .gte('timestamp', cutoffTime)

      const { count: criticalEvents } = await this.supabaseClient
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .gte('timestamp', cutoffTime)
        .eq('severity', 'critical')

      const { count: blockedRequests } = await this.supabaseClient
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .gte('timestamp', cutoffTime)
        .in('event_type', ['rate_limit_exceeded', 'intrusion_attempt'])

      // Get average response time
      const { data: responseTimeData } = await this.supabaseClient
        .from('performance_events')
        .select('response_time_ms')
        .gte('timestamp', cutoffTime)

      const averageResponseTime = responseTimeData?.length > 0
        ? responseTimeData.reduce((sum, event) => sum + event.response_time_ms, 0) / responseTimeData.length
        : 0

      // Get top attackers
      const { data: topAttackersData } = await this.supabaseClient
        .from('security_events')
        .select('ip_address, count(*)')
        .gte('timestamp', cutoffTime)
        .not('ip_address', 'eq', 'system')
        .not('severity', 'eq', 'low')
        .group('ip_address')
        .order('count', { ascending: false })
        .limit(5)

      const topAttackers = topAttackersData?.map(item => ({
        ip: item.ip_address,
        count: item.count
      })) || []

      return {
        totalEvents: totalEvents || 0,
        criticalEvents: criticalEvents || 0,
        blockedRequests: blockedRequests || 0,
        averageResponseTime,
        topAttackers
      }
    } catch (error) {
      console.error('Error fetching security metrics:', error)
      return {
        totalEvents: 0,
        criticalEvents: 0,
        blockedRequests: 0,
        averageResponseTime: 0,
        topAttackers: []
      }
    }
  }

  /**
   * Clear old events (maintenance function)
   */
  static async cleanupOldEvents(daysToKeep: number = 30): Promise<void> {
    if (!this.supabaseClient) return

    try {
      const cutoffTime = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000).toISOString()

      await this.supabaseClient
        .from('security_events')
        .delete()
        .lt('timestamp', cutoffTime)

      await this.supabaseClient
        .from('performance_events')
        .delete()
        .lt('timestamp', cutoffTime)

      console.log(`Cleaned up events older than ${daysToKeep} days`)
    } catch (error) {
      console.error('Error cleaning up old events:', error)
    }
  }

  /**
   * Force flush all queued events
   */
  static async forceFlush(): Promise<void> {
    await this.flushSecurityEvents()
    await this.flushPerformanceEvents()
  }

  /**
   * Get system health status
   */
  static getSystemHealth(): {
    isHealthy: boolean
    queueSizes: { security: number; performance: number }
    memoryUsage: NodeJS.MemoryUsage
    uptime: number
  } {
    return {
      isHealthy: this.eventQueue.length < 100 && this.performanceQueue.length < 200,
      queueSizes: {
        security: this.eventQueue.length,
        performance: this.performanceQueue.length
      },
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime()
    }
  }
}
