// Security system type definitions
export interface SecurityEvent {
  id?: string
  event_type: 'intrusion_attempt' | 'rate_limit_exceeded' | 'authentication_failure' | 'suspicious_activity' | 'validation_error'
  severity: 'low' | 'medium' | 'high' | 'critical'
  client_fingerprint: string
  ip_address: string
  user_agent: string
  details: Record<string, any>
  timestamp?: string
}

export interface PerformanceEvent {
  id?: string
  endpoint: string
  method: string
  response_time_ms: number
  status_code: number
  client_fingerprint: string
  ip_address: string
  timestamp?: string
}

export interface ClientFingerprint {
  ip: string
  userAgent: string
  acceptLanguage: string
  origin?: string
  referer?: string
  hash: string
  riskScore: number
}

export interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  skipSuccessfulRequests?: boolean
  skipFailedRequests?: boolean
  keyGenerator?: (fingerprint: string) => string
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  sanitizedData?: any
  riskScore: number
}

export interface IntrusionResult {
  isThreat: boolean
  threatType?: string
  confidence: number
  blockedPatterns: string[]
  riskScore: number
}

export interface SecurityConfig {
  rateLimiting: {
    general: RateLimitConfig
    auth: RateLimitConfig
    highRisk: RateLimitConfig
  }
  intrusion: {
    enabled: boolean
    blockThreshold: number
    patterns: {
      sql: string[]
      xss: string[]
      pathTraversal: string[]
      commandInjection: string[]
    }
  }
  monitoring: {
    enabled: boolean
    logLevel: 'info' | 'warn' | 'error'
    alertThresholds: {
      criticalEvents: number
      suspiciousActivities: number
      responseTime: number
    }
  }
  requestSigning: {
    enabled: boolean
    endpoints: string[]
    secretKey: string
    toleranceMs: number
  }
}

export interface SecurityHeaders {
  'Content-Security-Policy': string
  'Strict-Transport-Security': string
  'X-Frame-Options': string
  'X-Content-Type-Options': string
  'Referrer-Policy': string
  'Permissions-Policy': string
  'X-DNS-Prefetch-Control': string
  'X-Download-Options': string
  'X-Permitted-Cross-Domain-Policies': string
}

export interface MemoryStore {
  [key: string]: {
    count: number
    resetTime: number
    blocked?: boolean
  }
}
