// ===========================================
// OPTIONAL: ENHANCED SECURITY MIDDLEWARE  
// ===========================================
// Add these features to middleware.ts for paranoid security

import { NextRequest, NextResponse } from 'next/server'
import { verify } from 'jsonwebtoken'
import { createHash } from 'crypto'

// Enhanced rate limiting per wallet address
const walletRequests = new Map<string, number[]>()
const ipRequests = new Map<string, number[]>()

function generateDeviceFingerprint(request: NextRequest): string {
  const fingerprint = [
    request.headers.get('user-agent') || '',
    request.headers.get('accept-language') || '',
    request.geo?.country || '',
    request.geo?.city || ''
  ].join('|')
  
  return createHash('sha256').update(fingerprint).digest('hex').slice(0, 16)
}

function isWalletRateLimited(walletAddress: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 1000 // 1 minute
  const maxRequests = 30 // 30 requests per minute per wallet
  
  const requests = walletRequests.get(walletAddress) || []
  const recentRequests = requests.filter(time => now - time < windowMs)
  
  if (recentRequests.length >= maxRequests) {
    return true
  }
  
  recentRequests.push(now)
  walletRequests.set(walletAddress, recentRequests)
  return false
}

async function logSuspiciousActivity(
  walletAddress: string,
  ip: string,
  reason: string
) {
  // Log to your security monitoring system
  console.warn(`🚨 SUSPICIOUS ACTIVITY: ${reason}`, {
    wallet: walletAddress,
    ip,
    timestamp: new Date().toISOString()
  })
  
  // Could also send to external monitoring service
  // await sendToSecurityMonitoring({ wallet: walletAddress, ip, reason })
}

export async function enhancedSecurityMiddleware(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown'
  const deviceFingerprint = generateDeviceFingerprint(request)
  
  // Check if request has auth token
  const token = request.cookies.get('auth-token')?.value
  
  if (token) {
    try {
      const decoded = verify(token, process.env.WALLET_HASH_SECRET!) as any
      const walletAddress = decoded.walletAddress
      
      // Enhanced rate limiting per wallet
      if (isWalletRateLimited(walletAddress)) {
        await logSuspiciousActivity(
          walletAddress, 
          ip, 
          'Rate limit exceeded for wallet'
        )
        
        return new NextResponse('Rate limited', { 
          status: 429,
          headers: { 'Retry-After': '60' }
        })
      }
      
      // Check for session hijacking (device fingerprint changed)
      if (decoded.deviceFingerprint && decoded.deviceFingerprint !== deviceFingerprint) {
        await logSuspiciousActivity(
          walletAddress,
          ip,
          'Device fingerprint mismatch - possible session hijacking'
        )
        
        // Optional: Force re-authentication
        const response = NextResponse.redirect(new URL('/login', request.url))
        response.cookies.delete('auth-token')
        return response
      }
      
      // Add security headers to response
      const response = NextResponse.next()
      
      // Enhanced security headers
      response.headers.set('X-Wallet-Address', walletAddress.slice(0, 6) + '...' + walletAddress.slice(-4))
      response.headers.set('X-Device-Fingerprint', deviceFingerprint.slice(0, 8))
      response.headers.set('X-Session-Age', String(Date.now() - decoded.timestamp))
      
      return response
      
    } catch (error) {
      await logSuspiciousActivity('unknown', ip, 'Invalid JWT token')
    }
  }
  
  return NextResponse.next()
}

// Optional: Advanced session validation
export function validateSessionSecurity(request: NextRequest, decoded: any): boolean {
  const now = Date.now()
  
  // Check session age
  const sessionAge = now - decoded.timestamp
  const maxSessionAge = 24 * 60 * 60 * 1000 // 24 hours
  
  if (sessionAge > maxSessionAge) {
    return false
  }
  
  // Check if session is close to expiration and needs refresh
  const refreshThreshold = 2 * 60 * 60 * 1000 // 2 hours
  if (sessionAge > refreshThreshold) {
    // Could implement sliding session window here
    // issueNewToken(decoded.userId)
  }
  
  // Check for impossible travel (if tracking locations)
  // if (hasImpossibleTravel(decoded.lastLocation, currentLocation, decoded.lastSeen)) {
  //   return false
  // }
  
  return true
}

// Export both normal and enhanced middleware
export { middleware } from './middleware' // Your current middleware
export { enhancedSecurityMiddleware } // Optional enhanced version
