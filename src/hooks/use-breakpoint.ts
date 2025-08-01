'use client'

import { useState, useEffect } from 'react'

interface Breakpoints {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isLarge: boolean
  isHydrated: boolean
}

export function useBreakpoint(): Breakpoints {
  const [breakpoints, setBreakpoints] = useState<Breakpoints>({
    isMobile: false,
    isTablet: false,
    isDesktop: true, // Default to desktop to prevent hydration mismatch
    isLarge: false,
    isHydrated: false
  })

  useEffect(() => {
    const updateBreakpoints = () => {
      const width = window.innerWidth
      
      setBreakpoints({
        isMobile: width < 768,
        isTablet: width >= 768 && width < 1024,
        isDesktop: width >= 1024 && width < 1280,
        isLarge: width >= 1280,
        isHydrated: true
      })
    }

    // Initial check after hydration
    updateBreakpoints()

    // Listen for resize events
    window.addEventListener('resize', updateBreakpoints)

    return () => {
      window.removeEventListener('resize', updateBreakpoints)
    }
  }, [])

  return breakpoints
}