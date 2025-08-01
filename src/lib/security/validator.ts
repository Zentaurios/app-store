import crypto from 'crypto'
import { NextRequest } from 'next/server'
import { ClientFingerprint } from './types'

/**
 * Fortress-level request validator with comprehensive sanitization and validation
 */
export class RequestValidator {
  private static readonly DANGEROUS_PATTERNS = {
    sql: [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /('|(\\x27)|(\\x2D\\x2D)|(%27)|(%2D%2D))/gi,
      /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/gi,
      /(\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/gi,
    ],
    xss: [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
      /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
      /<link\b[^<]*(?:(?!<\/link>)<[^<]*)*<\/link>/gi,
    ],
    pathTraversal: [
      /\.\.[\/\\]/g,
      /\.(\/|\\)/g,
      /%2e%2e%2f/gi,
      /%252e%252e%252f/gi,
      /\.\.%2f/gi,
      /\.\.%5c/gi,
    ],
    commandInjection: [
      /[;&|`$(){}[\]]/g,
      /%3B|%26|%7C|%60|%24|%28|%29|%7B|%7D|%5B|%5D/gi,
      /\b(eval|exec|system|shell_exec|passthru|popen|proc_open)\b/gi,
    ]
  }

  private static readonly ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'https://localhost:3000',
    'https://app-store.base.org',
    // Add your production domains here
  ]

  /**
   * Generate client fingerprint for tracking and rate limiting
   */
  static generateClientFingerprint(request: NextRequest): ClientFingerprint {
    const ip = this.getClientIP(request)
    const userAgent = request.headers.get('user-agent') || ''
    const acceptLanguage = request.headers.get('accept-language') || ''
    const origin = request.headers.get('origin') || ''
    const referer = request.headers.get('referer') || ''

    const fingerprintData = `${ip}:${userAgent}:${acceptLanguage}:${origin}`
    const hash = crypto.createHash('sha256').update(fingerprintData).digest('hex').substring(0, 16)

    const riskScore = this.calculateRiskScore(ip, userAgent, origin)

    return {
      ip,
      userAgent,
      acceptLanguage,
      origin: origin || undefined,
      referer: referer || undefined,
      hash,
      riskScore
    }
  }

  /**
   * Extract real client IP from request headers
   */
  static getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for')
    const realIP = request.headers.get('x-real-ip')
    const cfConnectingIP = request.headers.get('cf-connecting-ip')

    if (cfConnectingIP) return cfConnectingIP
    if (realIP) return realIP
    if (forwarded) return forwarded.split(',')[0].trim()
    
    return request.ip || 'unknown'
  }

  /**
   * Calculate risk score based on client characteristics
   */
  private static calculateRiskScore(ip: string, userAgent: string, origin: string): number {
    let score = 0

    // IP-based risk factors
    if (ip === 'unknown' || !ip) score += 30
    if (this.isPrivateIP(ip)) score += 10
    if (this.isTorExitNode(ip)) score += 50

    // User agent risk factors
    if (!userAgent || userAgent.length < 10) score += 40
    if (this.isBotUserAgent(userAgent)) score += 30
    if (this.isOutdatedBrowser(userAgent)) score += 20

    // Origin risk factors
    if (!origin) score += 20
    if (origin && !this.ALLOWED_ORIGINS.includes(origin)) score += 50

    return Math.min(score, 100)
  }

  /**
   * Check if IP is private/internal
   */
  private static isPrivateIP(ip: string): boolean {
    const privateRanges = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^127\./,
      /^169\.254\./,
      /^::1$/,
      /^fc00::/,
      /^fe80::/
    ]
    return privateRanges.some(range => range.test(ip))
  }

  /**
   * Basic Tor exit node detection (in production, use a proper service)
   */
  private static isTorExitNode(ip: string): boolean {
    // This is a placeholder - in production, use a Tor exit node list service
    return false
  }

  /**
   * Detect bot user agents
   */
  private static isBotUserAgent(userAgent: string): boolean {
    const botPatterns = [
      /bot/i, /crawl/i, /spider/i, /scraper/i,
      /headless/i, /phantom/i, /selenium/i,
      /curl/i, /wget/i, /python/i, /node/i
    ]
    return botPatterns.some(pattern => pattern.test(userAgent))
  }

  /**
   * Detect outdated browsers
   */
  private static isOutdatedBrowser(userAgent: string): boolean {
    // Basic check for very old browsers
    return /MSIE [6-8]/i.test(userAgent) || /Chrome\/[1-5][0-9]/i.test(userAgent)
  }

  /**
   * Validate request origin
   */
  static validateOrigin(request: NextRequest): boolean {
    const origin = request.headers.get('origin')
    if (!origin) return false
    
    return this.ALLOWED_ORIGINS.includes(origin) || 
           origin.endsWith('.vercel.app') || 
           origin.includes('localhost')
  }

  /**
   * Sanitize input data
   */
  static sanitizeInput(input: any): any {
    if (typeof input === 'string') {
      return input
        .replace(/[<>]/g, '') // Remove < and >
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+=/gi, '') // Remove event handlers
        .trim()
    }

    if (Array.isArray(input)) {
      return input.map(item => this.sanitizeInput(item))
    }

    if (typeof input === 'object' && input !== null) {
      const sanitized: any = {}
      for (const [key, value] of Object.entries(input)) {
        sanitized[this.sanitizeInput(key)] = this.sanitizeInput(value)
      }
      return sanitized
    }

    return input
  }

  /**
   * Validate request data
   */
  static validateRequest(request: NextRequest, body?: any): {
    isValid: boolean
    errors: string[]
    riskScore: number
  } {
    const errors: string[] = []
    let riskScore = 0

    // Validate origin
    if (!this.validateOrigin(request)) {
      errors.push('Invalid origin')
      riskScore += 30
    }

    // Validate content length
    const contentLength = request.headers.get('content-length')
    if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) { // 10MB limit
      errors.push('Request too large')
      riskScore += 40
    }

    // Validate body for dangerous patterns if provided
    if (body) {
      const bodyStr = JSON.stringify(body)
      
      Object.entries(this.DANGEROUS_PATTERNS).forEach(([type, patterns]) => {
        patterns.forEach(pattern => {
          if (pattern.test(bodyStr)) {
            errors.push(`Potential ${type} injection detected`)
            riskScore += 50
          }
        })
      })
    }

    // Validate URL for path traversal
    const url = request.nextUrl.pathname
    this.DANGEROUS_PATTERNS.pathTraversal.forEach(pattern => {
      if (pattern.test(url)) {
        errors.push('Path traversal attempt detected')
        riskScore += 60
      }
    })

    return {
      isValid: errors.length === 0,
      errors,
      riskScore: Math.min(riskScore, 100)
    }
  }

  /**
   * Validate wallet address format
   */
  static validateWalletAddress(address: string): boolean {
    if (!address || typeof address !== 'string') return false
    
    // Ethereum address validation
    const ethAddressRegex = /^0x[a-fA-F0-9]{40}$/
    return ethAddressRegex.test(address)
  }

  /**
   * Validate UUID format
   */
  static validateUUID(uuid: string): boolean {
    if (!uuid || typeof uuid !== 'string') return false
    
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(uuid)
  }

  /**
   * Rate limit key generator
   */
  static generateRateLimitKey(fingerprint: ClientFingerprint, endpoint?: string): string {
    if (endpoint) {
      return `${fingerprint.hash}:${endpoint}`
    }
    return fingerprint.hash
  }
}
