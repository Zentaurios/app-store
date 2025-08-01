'use client'

import { useState, useEffect } from 'react'
import { SafeWalletButton } from '@/components/wallet/safe-wallet-button'
import { ThemeToggle } from '@/components/theme-toggle'
import { useLoadingState } from '@/lib/loading-provider'

export function ClientNavbarAuth() {
  const [mounted, setMounted] = useState(false)
  const [showWallet, setShowWallet] = useState(false)
  const loadingState = useLoadingState()

  useEffect(() => {
    setMounted(true)
    
    // Show wallet after a short delay to ensure providers are ready
    const timer = setTimeout(() => {
      setShowWallet(true)
    }, 200)

    return () => clearTimeout(timer)
  }, [])

  // Debug logging (remove this after testing)
  useEffect(() => {
    console.log('🐛 Navbar Debug:', {
      mounted,
      showWallet,
      loadingState
    })
  }, [mounted, showWallet, loadingState])

  if (!mounted) {
    return (
      <div className="flex items-center space-x-4">
        <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>
        <ThemeToggle />
      </div>
    )
  }

  return (
    <div className="flex items-center space-x-4">
      {/* Show wallet button after mount + delay */}
      {showWallet ? (
        <SafeWalletButton variant="dropdown" />
      ) : (
        <div className="h-10 w-32 bg-muted animate-pulse rounded-lg flex items-center justify-center text-xs">
          Loading...
        </div>
      )}
      
      <ThemeToggle />
    </div>
  )
}

export default ClientNavbarAuth
