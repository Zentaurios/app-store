'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useAccount } from 'wagmi'

interface LoadingContextType {
  isComponentsReady: boolean
  isWalletReady: boolean
  isMounted: boolean
  isWagmiReady: boolean
}

const LoadingContext = createContext<LoadingContextType>({
  isComponentsReady: false,
  isWalletReady: false,
  isMounted: false,
  isWagmiReady: false
})

export function useLoadingState() {
  return useContext(LoadingContext)
}

interface LoadingProviderProps {
  children: ReactNode
}

export function LoadingProvider({ children }: LoadingProviderProps) {
  const [isMounted, setIsMounted] = useState(false)
  const [isComponentsReady, setIsComponentsReady] = useState(false)
  const [isWalletReady, setIsWalletReady] = useState(false)
  const [isWagmiReady, setIsWagmiReady] = useState(false)

  useEffect(() => {
    // Step 1: Component is mounted
    setIsMounted(true)
    
    // Step 2: Wait for providers to initialize
    const timer1 = setTimeout(() => {
      setIsComponentsReady(true)
    }, 100)
    
    // Step 3: Wait for wallet providers
    const timer2 = setTimeout(() => {
      setIsWalletReady(true)
    }, 300)

    // Step 4: Wait for wagmi to be ready
    const timer3 = setTimeout(() => {
      setIsWagmiReady(true)
    }, 500)

    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [])

  return (
    <LoadingContext.Provider value={{
      isComponentsReady,
      isWalletReady,
      isMounted,
      isWagmiReady
    }}>
      {children}
    </LoadingContext.Provider>
  )
}

interface LoadingWrapperProps {
  children: ReactNode
  fallback?: ReactNode
  requireWallet?: boolean
  requireWagmi?: boolean
}

export function LoadingWrapper({ 
  children, 
  fallback = <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>,
  requireWallet = false,
  requireWagmi = false
}: LoadingWrapperProps) {
  const { isComponentsReady, isWalletReady, isMounted, isWagmiReady } = useLoadingState()
  
  const isReady = isMounted && 
                  isComponentsReady && 
                  (!requireWallet || isWalletReady) &&
                  (!requireWagmi || isWagmiReady)
  
  if (!isReady) {
    return <>{fallback}</>
  }
  
  return <>{children}</>
}

// Alternative wrapper that uses wagmi connection state
export function WagmiLoadingWrapper({
  children,
  fallback = <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  const { isConnected, isConnecting } = useAccount()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || isConnecting) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

export default LoadingProvider
