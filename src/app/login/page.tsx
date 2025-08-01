import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SmartLoginPage } from '@/components/auth/smart-login-page'

export const metadata: Metadata = {
  title: 'Creator Login - Base App Store',
  description: 'Connect your wallet and activate creator status to build onchain applications on Base.',
  robots: {
    index: false, // Don't index auth pages
    follow: true,
  },
}

// Loading component for Suspense boundary
function LoginLoadingFallback() {
  return (
    <div className="container-full py-16">
      <div className="max-w-md mx-auto text-center">
        <div className="animate-pulse space-y-4">
          <div className="w-20 h-20 mx-auto bg-muted rounded-full"></div>
          <div className="h-8 bg-muted rounded mx-auto w-3/4"></div>
          <div className="h-4 bg-muted rounded mx-auto w-full"></div>
          <div className="h-4 bg-muted rounded mx-auto w-2/3"></div>
          <div className="h-12 bg-muted rounded mx-auto w-48"></div>
          <div className="h-10 bg-muted rounded mx-auto w-full"></div>
        </div>
      </div>
    </div>
  )
}

/**
 * Smart Login Page - Adapts based on authentication state:
 * - Unauthenticated: Shows wallet connection
 * - Authenticated non-creator: Shows creator signup form
 * - Authenticated creator: Redirects to dashboard
 * 
 * This eliminates redirect loops and provides smooth UX
 */
export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Suspense boundary to handle any async loading states */}
      <Suspense fallback={<LoginLoadingFallback />}>
        {/* Smart login component that adapts to auth state */}
        <SmartLoginPage />
      </Suspense>
    </div>
  )
}