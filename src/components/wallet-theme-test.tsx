'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

export function WalletThemeTest() {
  const { theme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <div className="fixed top-4 left-4 p-4 bg-card border rounded-lg shadow-lg text-sm space-y-2 z-50 max-w-xs">
      <div className="font-bold">🔧 Theme Test</div>
      <div>Current: {theme}</div>
      <div>Resolved: {resolvedTheme}</div>
      <div>HTML attr: {document.documentElement.getAttribute('data-theme')}</div>
      
      {/* Test OnchainKit CSS Variables */}
      <div className="mt-2 space-y-1">
        <div className="text-xs font-semibold">OnchainKit Variables:</div>
        <div 
          className="p-2 rounded text-xs"
          style={{
            backgroundColor: 'var(--ock-bg-default)',
            color: 'var(--ock-text-foreground)',
            border: '1px solid var(--ock-line-default)'
          }}
        >
          OCK Default BG
        </div>
        <div 
          className="p-2 rounded text-xs"
          style={{
            backgroundColor: 'var(--ock-bg-primary)',
            color: 'var(--ock-text-inverse)'
          }}
        >
          OCK Primary BG
        </div>
      </div>

      {/* Test Tailwind Variables */}
      <div className="mt-2 space-y-1">
        <div className="text-xs font-semibold">Tailwind Variables:</div>
        <div className="p-2 bg-background text-foreground border rounded text-xs">
          TW Background
        </div>
        <div className="p-2 bg-muted text-muted-foreground border rounded text-xs">
          TW Muted
        </div>
      </div>
    </div>
  )
}

export default WalletThemeTest