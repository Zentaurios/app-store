'use client'

// Direct imports with loading wrapper approach
import { SafeWalletButton } from '@/components/wallet/safe-wallet-button'
import { ThemeToggle } from '@/components/theme-toggle'
import { LoadingWrapper } from '@/lib/loading-provider'

export function ClientNavbarAuth() {
  return (
    <div className="flex items-center space-x-4">
      {/* Safe wallet connection with loading wrapper */}
      <LoadingWrapper 
        requireWallet={true}
        fallback={<div className="h-10 w-40 bg-muted animate-pulse rounded-lg"></div>}
      >
        <SafeWalletButton variant="dropdown" />
      </LoadingWrapper>
      
      {/* Theme toggle */}
      <ThemeToggle />
    </div>
  )
}

export default ClientNavbarAuth
