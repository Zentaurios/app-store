'use client'

import { useOnchainKitAuth } from '@/components/wallet/onchain-auth-hook'
import { OnchainKitWalletButton } from '@/components/wallet/onchainkit-wallet-button'

/**
 * Test component to verify OnchainKit auth is working
 * Add this to any page to test the auth system
 */
export function AuthTestComponent() {
  const { 
    isAuthenticated, 
    isLoading, 
    profile, 
    mounted, 
    error 
  } = useOnchainKitAuth()

  if (!mounted) {
    return (
      <div className="p-4 border rounded-lg bg-muted">
        <div className="text-sm text-muted-foreground">Hydrating...</div>
      </div>
    )
  }

  return (
    <div className="p-4 border rounded-lg space-y-4">
      <h3 className="font-semibold">🔐 Auth Test Component</h3>
      
      <div className="space-y-2 text-sm">
        <div>
          <span className="font-medium">Authenticated:</span> 
          <span className={isAuthenticated ? 'text-green-600' : 'text-red-600'}>
            {isAuthenticated ? ' ✅ Yes' : ' ❌ No'}
          </span>
        </div>
        
        <div>
          <span className="font-medium">Loading:</span> 
          <span className={isLoading ? 'text-yellow-600' : 'text-gray-600'}>
            {isLoading ? ' ⏳ Yes' : ' ✅ No'}
          </span>
        </div>
        
        {profile && (
          <div>
            <span className="font-medium">Profile:</span>
            <div className="mt-1 p-2 bg-muted rounded text-xs">
              <div><strong>Name:</strong> {profile.display_name}</div>
              <div><strong>Address:</strong> {profile.wallet_address}</div>
              <div><strong>Role:</strong> {profile.role}</div>
            </div>
          </div>
        )}
        
        {error && (
          <div>
            <span className="font-medium text-red-600">Error:</span>
            <div className="text-red-600 text-xs">{error}</div>
          </div>
        )}
      </div>
      
      <div>
        <OnchainKitWalletButton />
      </div>
      
      <div className="text-xs text-muted-foreground">
        🎯 If you see this without 401 errors in the network tab, the fix worked!
      </div>
    </div>
  )
}

export default AuthTestComponent