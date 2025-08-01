'use client'

import { useRouter } from 'next/navigation'
import { OnchainKitWalletButton } from './onchainkit-wallet-button'
import { useOnchainKitAuth } from './onchain-auth-hook'

interface SimpleAuthCheckProps {
  children: React.ReactNode
}

export function SimpleAuthCheck({ children }: SimpleAuthCheckProps) {
  const { isAuthenticated, isLoading, profile, mounted } = useOnchainKitAuth()
  const router = useRouter()

  // Show loading state during hydration
  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Show auth prompt if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-6 max-w-md mx-auto px-4">
          <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold mb-2">Authentication Required</h1>
            <p className="text-muted-foreground mb-4">
              Connect your wallet and sign in to access this page
            </p>
            
            {/* Clean wallet button with no API polling */}
            <div className="flex justify-center">
              <OnchainKitWalletButton />
            </div>
          </div>
          <button
            onClick={() => router.push('/')}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    )
  }

  // Show authenticated content
  return (
    <div className="min-h-screen">
      {children}
    </div>
  )
}

export default SimpleAuthCheck