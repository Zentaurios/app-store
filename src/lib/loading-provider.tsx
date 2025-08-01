'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface LoadingContextType {
  isComponentsReady: boolean
  isWalletReady: boolean
  isMounted: boolean
}

const LoadingContext = createContext<LoadingContextType>({
  isComponentsReady: false,
  isWalletReady: false,
  isMounted: false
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

  useEffect(() => {
    // Step 1: Component is mounted
    setIsMounted(true)
    
    // Step 2: Wait a tick for providers to initialize
    const timer1 = setTimeout(() => {
      setIsComponentsReady(true)
    }, 50)
    
    // Step 3: Wait for wallet providers to be ready
    const timer2 = setTimeout(() => {
      setIsWalletReady(true)
    }, 100)

    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
    }
  }, [])

  return (
    <LoadingContext.Provider value={{
      isComponentsReady,
      isWalletReady,
      isMounted
    }}>
      {children}
    </LoadingContext.Provider>
  )
}

interface LoadingWrapperProps {
  children: ReactNode
  fallback?: ReactNode
  requireWallet?: boolean
}

export function LoadingWrapper({ 
  children, 
  fallback = <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>,
  requireWallet = false 
}: LoadingWrapperProps) {
  const { isComponentsReady, isWalletReady, isMounted } = useLoadingState()
  
  const isReady = isMounted && isComponentsReady && (!requireWallet || isWalletReady)
  
  if (!isReady) {
    return <>{fallback}</>
  }
  
  return <>{children}</>
}

export default LoadingProvider
