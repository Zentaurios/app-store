'use client'

import { useEffect, useState } from 'react'
import { useLoadingState } from '@/lib/loading-provider'
import { useAccount } from 'wagmi'
import { SafeWalletButton } from '@/components/wallet/safe-wallet-button'
import { ThemeToggle } from '@/components/theme-toggle'

export function ClientNavbarAuthDebug() {
  const [mounted, setMounted] = useState(false)
  const [debugMode, setDebugMode] = useState(false)
  const loadingState = useLoadingState()
  const { address, isConnected } = useAccount()

  useEffect(() => {
    setMounted(true)
    // Enable debug mode if URL has ?debug=true
    const urlParams = new URLSearchParams(window.location.search)
    setDebugMode(urlParams.get('debug') === 'true')
  }, [])

  // Debug panel (only shows if ?debug=true in URL)
  const debugPanel = debugMode && (
    <div className="fixed top-16 right-4 bg-black/90 text-white p-4 rounded-lg text-xs max-w-sm z-50">
      <div className="font-bold mb-2">🐛 Navbar Debug Panel</div>
      <div>Mounted: {mounted ? '✅' : '❌'}</div>
      <div>Components Ready: {loadingState.isComponentsReady ? '✅' : '❌'}</div>
      <div>Wallet Ready: {loadingState.isWalletReady ? '✅' : '❌'}</div>
      <div>Is Mounted: {loadingState.isMounted ? '✅' : '❌'}</div>
      <div>Wallet Connected: {isConnected ? '✅' : '❌'}</div>
      <div>Wallet Address: {address ? `${address.slice(0, 6)}...` : 'None'}</div>
      <div className="mt-2 text-yellow-300">
        Add ?debug=true to URL to see this panel
      </div>
    </div>
  )

  if (!mounted) {
    return (
      <div className="flex items-center space-x-4">
        <div className="h-10 w-40 bg-muted animate-pulse rounded-lg flex items-center justify-center text-xs">
          Mounting...
        </div>
        <ThemeToggle />
        {debugPanel}
      </div>
    )
  }

  const shouldShowWallet = loadingState.isComponentsReady && loadingState.isWalletReady && loadingState.isMounted

  return (
    <div className="flex items-center space-x-4">
      {shouldShowWallet ? (
        <SafeWalletButton variant="dropdown" />
      ) : (
        <div className="h-10 w-40 bg-muted animate-pulse rounded-lg flex items-center justify-center text-xs">
          {!loadingState.isMounted ? 'Loading...' : 
           !loadingState.isComponentsReady ? 'Components...' :
           !loadingState.isWalletReady ? 'Wallet...' : 'Ready'}
        </div>
      )}
      <ThemeToggle />
      {debugPanel}
    </div>
  )
}
