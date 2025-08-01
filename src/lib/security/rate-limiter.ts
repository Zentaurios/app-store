import { NextRequest } from 'next/server'
import { RateLimitConfig, ClientFingerprint, MemoryStore } from './types'

/**
 * Redis-backed distributed rate limiter with risk-based throttling
 */
export class RateLimiter {
  private static memoryStore: MemoryStore = {}
  private static redisClient: any = null

  // Rate limit configurations
  private static readonly CONFIGS: Record<string, RateLimitConfig> = {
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
  }

  /**
   * Initialize Redis client (falls back to memory store if unavailable)
   */
  static async initializeRedis() {
    try {
      // In production, initialize Redis client here
      // For now, we'll use memory store as fallback
      console.log('Rate limiter: Using memory store (Redis not configured)')
    } catch (error) {
      console.warn('Rate limiter: Redis unavailable, using memory store:', error)
    }
  }

  /**
   * Check rate limit for client
   */
  static async checkRateLimit(
    fingerprint: ClientFingerprint,
    endpoint: string = 'general'
  ): Promise<{
    allowed: boolean
    remaining: number
    resetTime: number
    retryAfter?: number
  }> {
    const configKey = this.getConfigKey(fingerprint, endpoint)
    const config = this.CONFIGS[configKey]
    const key = `${fingerprint.hash}:${endpoint}`

    if (this.redisClient) {
      return this.checkRedisRateLimit(key, config)
    } else {
      return this.checkMemoryRateLimit(key, config)
    }
  }

  /**
   * Determine rate limit config based on risk score and endpoint
   */
  private static getConfigKey(fingerprint: ClientFingerprint, endpoint: string): string {
    if (fingerprint.riskScore >= 70) return 'highRisk'
    if (endpoint.includes('auth') || endpoint.includes('login')) return 'auth'
    return 'general'
  }

  /**
   * Redis-based rate limiting
   */
  private static async checkRedisRateLimit(
    key: string,
    config: RateLimitConfig
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number; retryAfter?: number }> {
    try {
      const current = await this.redisClient.get(key)
      const now = Date.now()
      
      if (!current) {
        await this.redisClient.setex(key, Math.ceil(config.windowMs / 1000), '1')
        return {
          allowed: true,
          remaining: config.maxRequests - 1,
          resetTime: now + config.windowMs
        }
      }

      const count = parseInt(current)
      if (count >= config.maxRequests) {
        const ttl = await this.redisClient.ttl(key)
        return {
          allowed: false,
          remaining: 0,
          resetTime: now + (ttl * 1000),
          retryAfter: ttl
        }
      }

      await this.redisClient.incr(key)
      return {
        allowed: true,
        remaining: config.maxRequests - count - 1,
        resetTime: now + config.windowMs
      }
    } catch (error) {
      console.error('Redis rate limit error:', error)
      // Fallback to memory store
      return this.checkMemoryRateLimit(key, config)
    }
  }

  /**
   * Memory-based rate limiting (fallback)
   */
  private static checkMemoryRateLimit(
    key: string,
    config: RateLimitConfig
  ): { allowed: boolean; remaining: number; resetTime: number; retryAfter?: number } {
    const now = Date.now()
    const record = this.memoryStore[key]

    // Clean up expired records periodically
    this.cleanupMemoryStore()

    if (!record || now > record.resetTime) {
      this.memoryStore[key] = {
        count: 1,
        resetTime: now + config.windowMs,
        blocked: false
      }
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetTime: now + config.windowMs
      }
    }

    if (record.count >= config.maxRequests) {
      record.blocked = true
      return {
        allowed: false,
        remaining: 0,
        resetTime: record.resetTime,
        retryAfter: Math.ceil((record.resetTime - now) / 1000)
      }
    }

    record.count++
    return {
      allowed: true,
      remaining: config.maxRequests - record.count,
      resetTime: record.resetTime
    }
  }

  /**
   * Clean up expired memory store records
   */
  private static cleanupMemoryStore() {
    const now = Date.now()
    Object.keys(this.memoryStore).forEach(key => {
      if (this.memoryStore[key].resetTime < now) {
        delete this.memoryStore[key]
      }
    })
  }

  /**
   * Block a client temporarily
   */
  static async blockClient(fingerprint: ClientFingerprint, durationMs: number = 60000) {
    const key = `block:${fingerprint.hash}`
    const resetTime = Date.now() + durationMs

    if (this.redisClient) {
      await this.redisClient.setex(key, Math.ceil(durationMs / 1000), 'blocked')
    } else {
      this.memoryStore[key] = {
        count: 0,
        resetTime,
        blocked: true
      }
    }
  }

  /**
   * Check if client is blocked
   */
  static async isBlocked(fingerprint: ClientFingerprint): Promise<boolean> {
    const key = `block:${fingerprint.hash}`

    if (this.redisClient) {
      const result = await this.redisClient.get(key)
      return result === 'blocked'
    } else {
      const record = this.memoryStore[key]
      return record && record.blocked && Date.now() < record.resetTime
    }
  }

  /**
   * Get rate limit headers for response
   */
  static getRateLimitHeaders(result: {
    allowed: boolean
    remaining: number
    resetTime: number
    retryAfter?: number
  }): Record<string, string> {
    const headers: Record<string, string> = {
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': Math.ceil(result.resetTime / 1000).toString()
    }

    if (result.retryAfter) {
      headers['Retry-After'] = result.retryAfter.toString()
    }

    return headers
  }

  /**
   * Adaptive rate limiting based on server load
   */
  static async getAdaptiveLimit(baseConfig: RateLimitConfig): Promise<RateLimitConfig> {
    // In production, check server metrics (CPU, memory, response times)
    // For now, return base config
    return baseConfig
  }

  /**
   * Reset rate limit for a client (admin function)
   */
  static async resetRateLimit(fingerprint: ClientFingerprint, endpoint?: string) {
    const pattern = endpoint ? `${fingerprint.hash}:${endpoint}` : `${fingerprint.hash}:*`

    if (this.redisClient) {
      const keys = await this.redisClient.keys(pattern)
      if (keys.length > 0) {
        await this.redisClient.del(...keys)
      }
    } else {
      Object.keys(this.memoryStore).forEach(key => {
        if (key.startsWith(fingerprint.hash)) {
          delete this.memoryStore[key]
        }
      })
    }
  }

  /**
   * Get rate limit statistics
   */
  static async getRateLimitStats(fingerprint?: ClientFingerprint): Promise<{
    totalClients: number
    blockedClients: number
    topClients: Array<{ key: string; count: number }>
  }> {
    if (this.redisClient) {
      // Implement Redis-based stats
      return {
        totalClients: 0,
        blockedClients: 0,
        topClients: []
      }
    } else {
      const stats = {
        totalClients: 0,
        blockedClients: 0,
        topClients: [] as Array<{ key: string; count: number }>
      }

      const clientCounts: Record<string, number> = {}

      Object.entries(this.memoryStore).forEach(([key, record]) => {
        if (key.startsWith('block:')) {
          if (record.blocked) stats.blockedClients++
          return
        }

        stats.totalClients++
        const clientKey = key.split(':')[0]
        clientCounts[clientKey] = (clientCounts[clientKey] || 0) + record.count
      })

      stats.topClients = Object.entries(clientCounts)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)

      return stats
    }
  }
}
