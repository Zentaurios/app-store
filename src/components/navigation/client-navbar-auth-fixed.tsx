'use client'

import { useState, useEffect } from 'react'
import { CleanWalletButton } from '@/components/wallet/clean-wallet-button'
import { ThemeToggle } from '@/components/theme-toggle'

export function ClientNavbarAuth() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Prevent hydration mismatch by showing consistent loading state until mounted
  if (!mounted) {
    return (
      <div className="flex items-center space-x-4">
        <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>
        <ThemeToggle />
      </div>
    )
  }

  // After mounting, show the actual wallet component
  return (
    <div className="flex items-center space-x-4">
      <CleanWalletButton variant="dropdown" />
      <ThemeToggle />
    </div>
  )
}

export default ClientNavbarAuth