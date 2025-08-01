import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

/**
 * Enhanced middleware for Base App Store with JWT-based auth and security
 */

// Simple rate limiting for Edge Runtime
const requests = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 1000 // 1 minute
  const maxRequests = 60 // 60 requests per minute
  
  const userRequests = requests.get(ip) || []
  const recentRequests = userRequests.filter(time => now - time < windowMs)
  
  if (recentRequests.length >= maxRequests) {
    return true
  }
  
  recentRequests.push(now)
  requests.set(ip, recentRequests)
  return false
}

function getCookiePreferences(request: NextRequest) {
  try {
    const cookieConsent = request.cookies.get('cookie_consent')?.value
    if (cookieConsent) {
      return JSON.parse(cookieConsent)
    }
  } catch (error) {
    console.error('Error parsing cookie preferences:', error)
  }
  
  // Default preferences (necessary only)
  return {
    necessary: true,
    functional: false,
    analytics: false,
    marketing: false,
    personalization: false
  }
}

type CookiePreferences = {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
};

function shouldBlockNonEssentialCookies(preferences: CookiePreferences): boolean {
  // Block if user hasn't given consent or explicitly disabled categories
  return !preferences.functional && !preferences.analytics && 
         !preferences.marketing && !preferences.personalization
}

// Define the expected shape of the decoded JWT token
interface DecodedSIWEToken {
  type: string;
  timestamp: number;
  profile?: {
    id: string;
    wallet_address: string;
    is_creator?: boolean;
    role?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

async function getAuthStatus(request: NextRequest): Promise<{ authenticated: boolean; isCreator: boolean; profile?: DecodedSIWEToken["profile"] }> {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    console.log('🔑 Middleware: Checking auth token...', {
      hasToken: !!token,
      tokenLength: token ? token.length : 0,
      tokenPrefix: token ? token.substring(0, 20) + '...' : 'none'
    })
    
    if (!token) {
      console.log('❌ Middleware: No auth token found')
      return { authenticated: false, isCreator: false }
    }

    console.log('🔑 Middleware: Attempting to verify JWT...')
    
    // Convert secret to Uint8Array for jose
    const secret = new TextEncoder().encode(process.env.WALLET_HASH_SECRET!)
    
    // Verify JWT token with new SIWE format using jose
    const { payload: decoded } = await jwtVerify(token, secret, {
      issuer: 'base-app-store',
      audience: 'base-app-store-users'
    }) as { payload: DecodedSIWEToken }
    
    console.log('🔑 Middleware: JWT decoded successfully:', {
      type: decoded.type,
      hasProfile: !!decoded.profile,
      timestamp: decoded.timestamp,
      userId: decoded.userId
    })
    
    // Verify it's a SIWE token
    if (decoded.type !== 'siwe') {
      console.log('❌ Middleware: Invalid token type:', decoded.type)
      return { authenticated: false, isCreator: false }
    }
    
    // Check if token is expired (24 hours)
    const age = Date.now() - decoded.timestamp
    const maxAge = 24 * 60 * 60 * 1000
    if (age > maxAge) {
      console.log('❌ Middleware: Token expired:', {
        age: Math.round(age / 1000 / 60), // minutes
        maxAge: Math.round(maxAge / 1000 / 60) // minutes
      })
      return { authenticated: false, isCreator: false }
    }
    
    console.log('🔑 Middleware: Auth successful:', {
      id: decoded.profile?.id || decoded.userId,
      wallet_address: decoded.profile?.wallet_address,
      is_creator: decoded.profile?.is_creator,
      hasProfile: !!decoded.profile
    })
    
    return {
      authenticated: true,
      isCreator: !!decoded.profile?.is_creator,
      profile: decoded.profile
    }
  } catch (error) {
    console.error('❌ Middleware: JWT verification failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      hasSecret: !!process.env.WALLET_HASH_SECRET,
      secretLength: process.env.WALLET_HASH_SECRET ? process.env.WALLET_HASH_SECRET.length : 0
    })
    return { authenticated: false, isCreator: false }
  }
}

export async function middleware(request: NextRequest) {
  // Basic logging to verify middleware is running
  console.log('🛡️ Middleware triggered:', {
    path: request.nextUrl.pathname,
    method: request.method
  })
  
  // Get client IP
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
    request.headers.get('x-real-ip') || 
    '127.0.0.1'
  
  // Basic rate limiting
  if (isRateLimited(ip)) {
    return new NextResponse('Too Many Requests', { 
      status: 429,
      headers: { 'Retry-After': '60' }
    })
  }

  // Create response object
  let response = NextResponse.next()

  // Define route protection levels
  const creatorOnlyPaths = [
    '/dashboard',
    '/create',
    '/api/creator'
  ]
  
  const authRequiredPaths = [
    '/profile'
  ]

  const isCreatorRoute = creatorOnlyPaths.some(path => 
    request.nextUrl.pathname.startsWith(path)
  )
  
  const isAuthRoute = authRequiredPaths.some(path => 
    request.nextUrl.pathname.startsWith(path)
  )

  // Check authentication and creator status
  if (isCreatorRoute || isAuthRoute) {
    const { authenticated, isCreator, profile } = await getAuthStatus(request)
    
    // Debug logging for creator routes
    if (request.nextUrl.pathname.startsWith('/api/creator/') || request.nextUrl.pathname.startsWith('/dashboard')) {
      console.log('🔍 Middleware Debug:', {
        path: request.nextUrl.pathname,
        authenticated,
        isCreator,
        hasProfile: !!profile,
        profileId: profile?.id,
        profileRole: profile?.role,
        profileIsCreator: profile?.is_creator
      })
    }
    
    if (!authenticated) {
      // For API routes, return 401
      if (request.nextUrl.pathname.startsWith('/api/')) {
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required' }),
          { 
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      }
      
      // For pages, redirect to login
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', request.nextUrl.pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    // Check creator status for creator-only routes
    if (isCreatorRoute && !isCreator) {
      // For API routes, return 403
      if (request.nextUrl.pathname.startsWith('/api/')) {
        return new NextResponse(
          JSON.stringify({ error: 'Creator access required' }),
          { 
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      }
      
      
      const signupUrl = new URL('/login', request.url)
      signupUrl.searchParams.set('redirect', request.nextUrl.pathname)
      return NextResponse.redirect(signupUrl)
    }
    
    // Add validated user info to headers for API routes
    if (request.nextUrl.pathname.startsWith('/api/') && authenticated && profile) {
      const requestHeaders = new Headers(request.headers)
      requestHeaders.set('X-User-ID', profile.id)
      requestHeaders.set('X-User-Wallet', profile.wallet_address)
      requestHeaders.set('X-Is-Creator', isCreator.toString())
      requestHeaders.set('X-User-Role', profile.role || 'user')
      
      response = NextResponse.next({
        request: {
          headers: requestHeaders
        }
      })
    }
  }

  // Get cookie preferences
  const cookiePreferences = getCookiePreferences(request)
  
  // Handle cookie consent enforcement
  if (shouldBlockNonEssentialCookies(cookiePreferences)) {
    // Remove non-essential cookies if user hasn't consented
    const nonEssentialCookies = [
      '_ga', '_gid', '_gat', '_gtag', // Google Analytics
      '_fbp', '_fbc', 'fbm_', 'fbsr_', // Facebook
      'twclid', '_twitter_sess', // Twitter
      'theme_preference', 'language_preference', 'dashboard_layout', // Functional
      'user_preferences', 'recommended_apps', 'ai_model_preferences' // Personalization
    ]
    
    nonEssentialCookies.forEach(cookieName => {
      if (request.cookies.has(cookieName)) {
        response.cookies.delete(cookieName)
      }
    })
  }
  
  // Add comprehensive security headers
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-DNS-Prefetch-Control', 'off')
  response.headers.set('X-Download-Options', 'noopen')
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none')
  
  // Content Security Policy (enhanced for SIWE authentication)
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://cdn.coinbase.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://vitals.vercel-insights.com https://api.developer.coinbase.com https://*.coinbase.com https://eth.merkle.io https://*.base.org https://base-mainnet.g.alchemy.com https://mainnet.base.org https://rpc.ankr.com https://base.blockpi.network https://*.metamask.io https://metamask-sdk.api.cx.metamask.io https://*.walletconnect.com https://*.walletconnect.org https://bridge.walletconnect.org https://relay.walletconnect.com https://*.infura.io https://cloudflare-eth.com https://dnssec-oracle.ens.domains/",
    "frame-src 'self' https://*.coinbase.com https://coinbase.com https://*.metamask.io https://connect.trezor.io https://v0.dev https://*.v0.dev https://vercel.app https://*.vercel.app https://*.vusercontent.net https://vusercontent.net",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
  
  // Debug log CSP for wallet routes
  if (request.nextUrl.pathname === '/' || request.nextUrl.pathname.includes('wallet')) {
    console.log('🔒 CSP for wallet route:', {
      path: request.nextUrl.pathname,
      connectSrcIncludes: {
        metamask: csp.includes('metamask-sdk.api.cx.metamask.io'),
        coinbase: csp.includes('api.developer.coinbase.com'),
        walletconnect: csp.includes('bridge.walletconnect.org')
      }
    })
  }
  
  response.headers.set('Content-Security-Policy', csp)
  
  // Add cookie consent headers for analytics scripts
  if (cookiePreferences.analytics) {
    response.headers.set('X-Analytics-Consent', 'granted')
  } else {
    response.headers.set('X-Analytics-Consent', 'denied')
  }
  
  if (cookiePreferences.marketing) {
    response.headers.set('X-Marketing-Consent', 'granted')
  } else {
    response.headers.set('X-Marketing-Consent', 'denied')
  }
  
  // Session security headers
  response.headers.set('X-Session-Security', 'enforced')
  
  // Base branding
  response.headers.set('X-Powered-By', 'Base App Store')
  
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
