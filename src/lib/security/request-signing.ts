import crypto from 'crypto'
import { NextRequest } from 'next/server'

/**
 * HMAC request authentication for sensitive operations
 */
export class RequestSigner {
  private static readonly SECRET_KEY = process.env.REQUEST_SIGNING_SECRET || 'fallback-secret-key'
  private static readonly ALGORITHM = 'sha256'
  private static readonly TOLERANCE_MS = 300000 // 5 minutes

  // Sensitive endpoints that require signature verification
  private static readonly SIGNED_ENDPOINTS = [
    '/api/auth/wallet',
    '/api/apps/create',
    '/api/apps/upload',
    '/api/apps/publish',
    '/api/creator/profile',
    '/api/admin/',
    '/api/payments/',
  ]

  /**
   * Check if endpoint requires signature verification
   */
  static requiresSignature(pathname: string): boolean {
    return this.SIGNED_ENDPOINTS.some(endpoint => pathname.startsWith(endpoint))
  }

  /**
   * Generate request signature
   */
  static generateSignature(
    method: string,
    pathname: string,
    timestamp: number,
    body?: string | ArrayBuffer,
    nonce?: string
  ): string {
    const bodyStr = body ? (typeof body === 'string' ? body : Buffer.from(body).toString()) : ''
    const nonceStr = nonce || crypto.randomBytes(16).toString('hex')
    
    const payload = `${method.toUpperCase()}|${pathname}|${timestamp}|${nonceStr}|${bodyStr}`
    
    return crypto
      .createHmac(this.ALGORITHM, this.SECRET_KEY)
      .update(payload)
      .digest('hex')
  }

  /**
   * Verify request signature
   */
  static verifySignature(request: NextRequest, body?: string): {
    isValid: boolean
    error?: string
    details?: any
  } {
    try {
      const signature = request.headers.get('x-signature')
      const timestamp = request.headers.get('x-timestamp')
      const nonce = request.headers.get('x-nonce')

      if (!signature || !timestamp || !nonce) {
        return {
          isValid: false,
          error: 'Missing required signature headers',
          details: {
            hasSignature: !!signature,
            hasTimestamp: !!timestamp,
            hasNonce: !!nonce
          }
        }
      }

      // Verify timestamp is within tolerance
      const requestTime = parseInt(timestamp)
      const now = Date.now()
      
      if (isNaN(requestTime)) {
        return {
          isValid: false,
          error: 'Invalid timestamp format'
        }
      }

      if (Math.abs(now - requestTime) > this.TOLERANCE_MS) {
        return {
          isValid: false,
          error: 'Request timestamp outside tolerance window',
          details: {
            requestTime,
            serverTime: now,
            difference: Math.abs(now - requestTime),
            tolerance: this.TOLERANCE_MS
          }
        }
      }

      // Generate expected signature
      const expectedSignature = this.generateSignature(
        request.method,
        request.nextUrl.pathname,
        requestTime,
        body,
        nonce
      )

      // Verify signature using constant-time comparison
      const isValid = this.constantTimeEquals(signature, expectedSignature)

      if (!isValid) {
        return {
          isValid: false,
          error: 'Invalid signature',
          details: {
            provided: signature.substring(0, 8) + '...',
            expected: expectedSignature.substring(0, 8) + '...'
          }
        }
      }

      return { isValid: true }

    } catch (error) {
      return {
        isValid: false,
        error: 'Signature verification failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   */
  private static constantTimeEquals(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false
    }

    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }

    return result === 0
  }

  /**
   * Generate client-side signature helpers (for use in frontend)
   */
  static generateClientSignature = {
    /**
     * Create signature headers for fetch requests
     */
    createHeaders: (method: string, pathname: string, body?: any): Record<string, string> => {
      const timestamp = Date.now()
      const nonce = crypto.randomBytes(16).toString('hex')
      const bodyStr = body ? JSON.stringify(body) : ''
      
      const signature = RequestSigner.generateSignature(method, pathname, timestamp, bodyStr, nonce)
      
      return {
        'X-Signature': signature,
        'X-Timestamp': timestamp.toString(),
        'X-Nonce': nonce,
        'Content-Type': 'application/json'
      }
    },

    /**
     * Sign a fetch request
     */
    signRequest: async (url: string, options: RequestInit = {}): Promise<RequestInit> => {
      const pathname = new URL(url, 'http://localhost').pathname
      const method = options.method || 'GET'
      const body = options.body

      const headers = RequestSigner.generateClientSignature.createHeaders(
        method,
        pathname,
        body ? (typeof body === 'string' ? JSON.parse(body) : body) : undefined
      )

      return {
        ...options,
        headers: {
          ...options.headers,
          ...headers
        }
      }
    }
  }

  /**
   * Middleware helper for signature verification
   */
  static async verifyMiddleware(request: NextRequest, body?: string): Promise<{
    shouldVerify: boolean
    isValid: boolean
    error?: string
    headers?: Record<string, string>
  }> {
    const shouldVerify = this.requiresSignature(request.nextUrl.pathname)
    
    if (!shouldVerify) {
      return { shouldVerify: false, isValid: true }
    }

    const result = this.verifySignature(request, body)
    
    return {
      shouldVerify: true,
      isValid: result.isValid,
      error: result.error,
      headers: result.isValid ? undefined : {
        'X-Signature-Error': result.error || 'Signature verification failed'
      }
    }
  }

  /**
   * Generate nonce for client use
   */
  static generateNonce(): string {
    return crypto.randomBytes(16).toString('hex')
  }

  /**
   * Validate nonce format
   */
  static validateNonce(nonce: string): boolean {
    return /^[a-f0-9]{32}$/i.test(nonce)
  }

  /**
   * Get signing configuration for client
   */
  static getClientConfig(): {
    algorithm: string
    toleranceMs: number
    requiredHeaders: string[]
    signedEndpoints: string[]
  } {
    return {
      algorithm: this.ALGORITHM,
      toleranceMs: this.TOLERANCE_MS,
      requiredHeaders: ['x-signature', 'x-timestamp', 'x-nonce'],
      signedEndpoints: this.SIGNED_ENDPOINTS
    }
  }

  /**
   * Rotate signing secret (admin function)
   */
  static rotateSecret(newSecret: string): boolean {
    try {
      // In production, this would update the environment variable
      // and notify all services of the new secret
      process.env.REQUEST_SIGNING_SECRET = newSecret
      console.log('Request signing secret rotated')
      return true
    } catch (error) {
      console.error('Failed to rotate signing secret:', error)
      return false
    }
  }

  /**
   * Validate signature configuration
   */
  static validateConfiguration(): {
    isValid: boolean
    issues: string[]
  } {
    const issues: string[] = []

    if (!this.SECRET_KEY || this.SECRET_KEY === 'fallback-secret-key') {
      issues.push('REQUEST_SIGNING_SECRET not configured or using fallback')
    }

    if (this.SECRET_KEY && this.SECRET_KEY.length < 32) {
      issues.push('Request signing secret is too short (minimum 32 characters)')
    }

    if (this.TOLERANCE_MS < 30000) {
      issues.push('Signature tolerance window is too short (minimum 30 seconds)')
    }

    if (this.TOLERANCE_MS > 600000) {
      issues.push('Signature tolerance window is too long (maximum 10 minutes)')
    }

    return {
      isValid: issues.length === 0,
      issues
    }
  }
}
