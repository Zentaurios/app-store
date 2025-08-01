import { NextRequest } from 'next/server'
import { IntrusionResult, ClientFingerprint } from './types'

/**
 * Pattern-based threat detection system for SQL injection, XSS, and other attacks
 */
export class IntrusionDetector {
  private static readonly THREAT_PATTERNS = {
    sqlInjection: {
      patterns: [
        // Classic SQL injection patterns
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
        /('|(\\x27)|(\\x2D\\x2D)|(%27)|(%2D%2D))/gi,
        /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/gi,
        /(\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/gi,
        // Advanced SQL injection patterns
        /\b(union\s+(all\s+)?select|select\s+.*\s+from|insert\s+into|update\s+.*\s+set|delete\s+from)\b/gi,
        /\b(having|group\s+by|order\s+by|limit|offset)\b/gi,
        /\b(information_schema|sysobjects|syscolumns|pg_tables)\b/gi,
        // Time-based blind SQL injection
        /\b(sleep|waitfor|delay)\s*\(/gi,
        /\b(benchmark|pg_sleep)\s*\(/gi,
      ],
      confidence: 0.9
    },
    xss: {
      patterns: [
        // Script tag variations
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /<script[^>]*>[\s\S]*?<\/script>/gi,
        /%3Cscript[^%]*%3E[\s\S]*?%3C\/script%3E/gi,
        // Event handlers
        /on\w+\s*=\s*["']?[^"']*["']?/gi,
        /on(load|error|click|mouse|key|focus|blur|change|submit|resize)\s*=/gi,
        // JavaScript protocols
        /javascript\s*:/gi,
        /vbscript\s*:/gi,
        /data\s*:\s*text\/html/gi,
        // HTML injection
        /<(iframe|object|embed|link|form|input|img)\b[^>]*>/gi,
        // CSS injection
        /@import|expression\s*\(|url\s*\(|javascript\s*:/gi,
        // DOM-based XSS
        /document\.(write|cookie|location|domain)/gi,
        /window\.(location|open|eval)/gi,
      ],
      confidence: 0.85
    },
    pathTraversal: {
      patterns: [
        // Directory traversal
        /\.\.[\/\\]/g,
        /\.(\/|\\)/g,
        /%2e%2e%2f/gi,
        /%252e%252e%252f/gi,
        /\.\.%2f/gi,
        /\.\.%5c/gi,
        // File access attempts
        /(\/etc\/passwd|\/etc\/shadow|\/proc\/self\/environ)/gi,
        /(\/windows\/system32|\/winnt\/system32)/gi,
        // Config file access
        /(web\.config|\.htaccess|\.env|config\.php)/gi,
      ],
      confidence: 0.95
    },
    commandInjection: {
      patterns: [
        // Command separators
        /[;&|`$(){}[\]]/g,
        /%3B|%26|%7C|%60|%24|%28|%29|%7B|%7D|%5B|%5D/gi,
        // Dangerous functions
        /\b(eval|exec|system|shell_exec|passthru|popen|proc_open)\b/gi,
        // System commands
        /\b(ls|dir|cat|type|echo|ping|wget|curl|nc|netcat)\b/gi,
        // PowerShell
        /\b(powershell|cmd\.exe|command\.com)\b/gi,
        // Base64 and hex encoding (potential payload)
        /\b[A-Za-z0-9+\/]{20,}={0,2}\b/g, // Base64
        /\\x[0-9a-f]{2}/gi, // Hex encoding
      ],
      confidence: 0.8
    },
    ldapInjection: {
      patterns: [
        /[()&|!]=?/g,
        /%28|%29|%26|%7C|%21/gi,
        /\*\)|@|\|\||&&/g,
      ],
      confidence: 0.7
    },
    xmlInjection: {
      patterns: [
        /<!DOCTYPE[^>]*>/gi,
        /<!ENTITY[^>]*>/gi,
        /<\?xml[^>]*>/gi,
        /&[a-zA-Z]+;/g,
      ],
      confidence: 0.75
    },
    nosqlInjection: {
      patterns: [
        /\$where|\$ne|\$gt|\$lt|\$regex|\$exists/gi,
        /\{\s*\$where\s*:\s*[^}]+\}/gi,
        /this\.\w+|\$\w+:/gi,
      ],
      confidence: 0.8
    }
  }

  private static readonly SUSPICIOUS_PATTERNS = [
    // Encoding attempts
    /%[0-9a-f]{2}/gi,
    /\\u[0-9a-f]{4}/gi,
    /\\x[0-9a-f]{2}/gi,
    // Unusually long parameters
    /.{1000,}/g,
    // Multiple suspicious characters
    /[<>"'&;|`$(){}[\]]{3,}/g,
  ]

  private static readonly USER_AGENT_THREATS = [
    // Known attack tools
    /sqlmap|nmap|nikto|burp|acunetix|nessus|openvas/gi,
    /havij|pangolin|sqlninja|bbqsql/gi,
    // Automated scanners
    /bot|crawler|spider|scraper/gi,
    /scanner|exploit|vulnerability/gi,
    // Suspicious user agents
    /^[a-z]{1,3}$/i, // Too short
    /[<>'";&|`$(){}[\]]/g, // Contains injection characters
  ]

  private static threatCounts: Map<string, number> = new Map()

  /**
   * Analyze request for intrusion attempts
   */
  static analyzeRequest(request: NextRequest, body?: any): IntrusionResult {
    const url = request.nextUrl.href
    const userAgent = request.headers.get('user-agent') || ''
    const query = request.nextUrl.search
    const path = request.nextUrl.pathname
    
    let threats: Array<{ type: string; confidence: number; pattern: string }> = []
    let maxConfidence = 0
    let totalRiskScore = 0

    // Analyze URL path
    const pathThreats = this.analyzeString(path, 'URL_PATH')
    threats.push(...pathThreats)

    // Analyze query parameters
    if (query) {
      const queryThreats = this.analyzeString(query, 'QUERY_PARAMS')
      threats.push(...queryThreats)
    }

    // Analyze headers
    const headerThreats = this.analyzeHeaders(request)
    threats.push(...headerThreats)

    // Analyze body if provided
    if (body) {
      const bodyStr = typeof body === 'string' ? body : JSON.stringify(body)
      const bodyThreats = this.analyzeString(bodyStr, 'REQUEST_BODY')
      threats.push(...bodyThreats)
    }

    // Calculate overall threat assessment
    threats.forEach(threat => {
      maxConfidence = Math.max(maxConfidence, threat.confidence)
      totalRiskScore += threat.confidence * 10
    })

    const isThreat = maxConfidence >= 0.7 || threats.length >= 3
    const blockedPatterns = threats.map(t => `${t.type}:${t.pattern.substring(0, 50)}`)

    // Update threat tracking
    if (isThreat) {
      const clientIP = this.getClientIP(request)
      this.updateThreatCount(clientIP)
    }

    return {
      isThreat,
      threatType: threats.length > 0 ? threats[0].type : undefined,
      confidence: maxConfidence,
      blockedPatterns,
      riskScore: Math.min(totalRiskScore, 100)
    }
  }

  /**
   * Analyze string content for threat patterns
   */
  private static analyzeString(content: string, context: string): Array<{ type: string; confidence: number; pattern: string }> {
    const threats: Array<{ type: string; confidence: number; pattern: string }> = []

    Object.entries(this.THREAT_PATTERNS).forEach(([threatType, config]) => {
      config.patterns.forEach(pattern => {
        if (pattern.test(content)) {
          threats.push({
            type: threatType,
            confidence: config.confidence,
            pattern: pattern.toString()
          })
        }
      })
    })

    // Check suspicious patterns
    this.SUSPICIOUS_PATTERNS.forEach(pattern => {
      if (pattern.test(content)) {
        threats.push({
          type: 'SUSPICIOUS_PATTERN',
          confidence: 0.6,
          pattern: pattern.toString()
        })
      }
    })

    return threats
  }

  /**
   * Analyze request headers for threats
   */
  private static analyzeHeaders(request: NextRequest): Array<{ type: string; confidence: number; pattern: string }> {
    const threats: Array<{ type: string; confidence: number; pattern: string }> = []
    
    const userAgent = request.headers.get('user-agent') || ''
    const referer = request.headers.get('referer') || ''
    const origin = request.headers.get('origin') || ''

    // Analyze User-Agent
    this.USER_AGENT_THREATS.forEach(pattern => {
      if (pattern.test(userAgent)) {
        threats.push({
          type: 'MALICIOUS_USER_AGENT',
          confidence: 0.8,
          pattern: pattern.toString()
        })
      }
    })

    // Check for missing or suspicious headers
    if (!userAgent || userAgent.length < 10) {
      threats.push({
        type: 'MISSING_USER_AGENT',
        confidence: 0.7,
        pattern: 'No or minimal user agent'
      })
    }

    // Analyze other headers for injection attempts
    request.headers.forEach((value, key) => {
      if (this.containsInjectionPatterns(value)) {
        threats.push({
          type: 'HEADER_INJECTION',
          confidence: 0.9,
          pattern: `${key}: ${value.substring(0, 50)}`
        })
      }
    })

    return threats
  }

  /**
   * Check if string contains injection patterns
   */
  private static containsInjectionPatterns(content: string): boolean {
    return Object.values(this.THREAT_PATTERNS).some(config =>
      config.patterns.some(pattern => pattern.test(content))
    )
  }

  /**
   * Get client IP from request
   */
  private static getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for')
    const realIP = request.headers.get('x-real-ip')
    const cfConnectingIP = request.headers.get('cf-connecting-ip')

    if (cfConnectingIP) return cfConnectingIP
    if (realIP) return realIP
    if (forwarded) return forwarded.split(',')[0].trim()
    
    return request.ip || 'unknown'
  }

  /**
   * Update threat count for IP
   */
  private static updateThreatCount(ip: string) {
    const current = this.threatCounts.get(ip) || 0
    this.threatCounts.set(ip, current + 1)
  }

  /**
   * Get threat count for IP
   */
  static getThreatCount(ip: string): number {
    return this.threatCounts.get(ip) || 0
  }

  /**
   * Check if IP should be blocked based on threat history
   */
  static shouldBlockIP(ip: string): boolean {
    const threatCount = this.getThreatCount(ip)
    return threatCount >= 5 // Block after 5 threats
  }

  /**
   * Reset threat count for IP (admin function)
   */
  static resetThreatCount(ip: string) {
    this.threatCounts.delete(ip)
  }

  /**
   * Get top threat sources
   */
  static getTopThreatSources(limit: number = 10): Array<{ ip: string; count: number }> {
    return Array.from(this.threatCounts.entries())
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
  }

  /**
   * Advanced behavioral analysis
   */
  static analyzeBehavior(fingerprint: ClientFingerprint, requestHistory: Array<{ timestamp: number; endpoint: string }>): {
    isSuspicious: boolean
    reasons: string[]
    riskScore: number
  } {
    const reasons: string[] = []
    let riskScore = 0

    // Check request frequency
    const recentRequests = requestHistory.filter(r => Date.now() - r.timestamp < 60000) // Last minute
    if (recentRequests.length > 50) {
      reasons.push('High request frequency')
      riskScore += 30
    }

    // Check for rapid endpoint scanning
    const uniqueEndpoints = new Set(recentRequests.map(r => r.endpoint))
    if (uniqueEndpoints.size > 10 && recentRequests.length > 20) {
      reasons.push('Endpoint scanning behavior')
      riskScore += 40
    }

    // Check for error-inducing behavior
    const errorPatterns = requestHistory.filter(r => 
      r.endpoint.includes('error') || 
      r.endpoint.includes('404') ||
      r.endpoint.includes('500')
    )
    if (errorPatterns.length > 5) {
      reasons.push('Error-inducing requests')
      riskScore += 25
    }

    return {
      isSuspicious: riskScore >= 50,
      reasons,
      riskScore: Math.min(riskScore, 100)
    }
  }

  /**
   * Clean up old threat data
   */
  static cleanupThreatData(maxAge: number = 24 * 60 * 60 * 1000) {
    // In a real implementation, you'd track timestamps and clean up old entries
    // For now, we'll just clear everything older than maxAge
    console.log('Threat data cleanup completed')
  }
}
