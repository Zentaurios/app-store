'use client'

import { useState, useEffect } from 'react'
import { useAccount, useDisconnect, useSignMessage } from 'wagmi'
import { 
  ConnectWallet, 
  Wallet, 
  WalletDropdown, 
  WalletDropdownDisconnect 
} from '@coinbase/onchainkit/wallet'
import { 
  Avatar, 
  Name, 
  Identity, 
  Address, 
  EthBalance 
} from '@coinbase/onchainkit/identity'
import { toast } from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Loader2, Shield, Wallet as WalletIcon } from 'lucide-react'

interface SafeWalletButtonProps {
  showProfile?: boolean
  variant?: 'default' | 'dropdown' | 'compact'
  onAuthSuccess?: () => void
  className?: string
  size?: 'sm' | 'default' | 'lg'
}

export function SafeWalletButton({ 
  showProfile = true, 
  variant = 'dropdown',
  onAuthSuccess,
  className,
  size = 'default'
}: SafeWalletButtonProps) {
  const [mounted, setMounted] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { signMessageAsync } = useSignMessage()

  // Mount safety
  useEffect(() => {
    setMounted(true)
    checkExistingSession()
  }, [])

  // Check for existing session
  const checkExistingSession = async () => {
    try {
      // Check for auth cookie
      const hasAuthCookie = typeof window !== 'undefined' && 
        document.cookie.includes('auth-token=')
      
      if (hasAuthCookie) {
        // Try to get current session
        const { getCurrentSessionAction } = await import('@/app/actions/siwe-auth')
        const result = await getCurrentSessionAction()
        
        if (result.success && result.profile) {
          setProfile(result.profile)
        }
      }
    } catch (error) {
      console.log('Session check failed:', error)
    }
  }

  const handleAuthenticate = async () => {
    if (!address || isAuthenticating || profile) return

    setIsAuthenticating(true)
    setAuthError(null)
    
    try {
      toast.loading('Please sign the message in your wallet...', { id: 'auth-loading' })
      
      // Generate SIWE message
      const { generateSiweMessage, authenticateWithSiwe } = await import('@/app/actions/siwe-auth')
      
      const messageResult = await generateSiweMessage(address, window.location.host)
      if (!messageResult.success) {
        throw new Error(messageResult.error || 'Failed to generate message')
      }

      // Sign message
      const signature = await signMessageAsync({
        message: messageResult.message!
      })

      // Authenticate
      const authResult = await authenticateWithSiwe(
        messageResult.message!,
        signature,
        address,
        window.location.host
      )

      if (!authResult.success) {
        throw new Error(authResult.error || 'Authentication failed')
      }

      setProfile(authResult.profile!)
      
      toast.dismiss('auth-loading')
      toast.success('🎉 Successfully authenticated!')
      
      if (onAuthSuccess) {
        onAuthSuccess()
      }
    } catch (error: any) {
      toast.dismiss('auth-loading')
      const errorMessage = error.message || 'Authentication failed'
      setAuthError(errorMessage)
      
      if (errorMessage.includes('User rejected') || errorMessage.includes('User denied')) {
        toast.error('Signature cancelled')
      } else {
        toast.error('Authentication failed - please try again')
      }
    } finally {
      setIsAuthenticating(false)
    }
  }

  const handleSignOut = async () => {
    try {
      const { clearAuthSession } = await import('@/app/actions/siwe-auth')
      await clearAuthSession()
      
      setProfile(null)
      setAuthError(null)
      disconnect()
      toast.success('Signed out successfully')
    } catch (error) {
      console.error('Sign out error:', error)
      toast.error('Sign out failed')
    }
  }

  // Show loading skeleton during hydration
  if (!mounted) {
    return <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>
  }

  // Show loading state during authentication
  if (isAuthenticating) {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Authenticating...</span>
      </div>
    )
  }

  // Show authenticated state with profile
  if (profile && showProfile) {
    return (
      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-sm">
          <div className="font-medium text-foreground">{profile.display_name}</div>
          <div className="text-muted-foreground text-xs">
            {profile.wallet_address?.slice(0, 6)}...{profile.wallet_address?.slice(-4)}
          </div>
        </div>
        <Button
          onClick={handleSignOut}
          variant="outline"
          size="sm"
          className={className}
        >
          Sign Out
        </Button>
      </div>
    )
  }

  // Compact variant for login page
  if (variant === 'compact') {
    if (!isConnected) {
      return (
        <Button 
          disabled 
          variant="outline" 
          size={size}
          className={className}
        >
          <WalletIcon className="mr-2 h-4 w-4" />
          Connect Wallet First
        </Button>
      )
    }

    return (
      <Button 
        onClick={handleAuthenticate}
        disabled={isAuthenticating}
        size={size}
        className={className}
      >
        {isAuthenticating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Authenticating...
          </>
        ) : (
          <>
            <Shield className="mr-2 h-4 w-4" />
            Sign in with Ethereum
          </>
        )}
      </Button>
    )
  }

  // Default variant - basic auth button without OnchainKit when not connected
  if (variant === 'default' && !isConnected) {
    return (
      <Button 
        disabled 
        variant="outline" 
        size={size}
        className={className}
      >
        <WalletIcon className="mr-2 h-4 w-4" />
        Connect Wallet
      </Button>
    )
  }

  if (variant === 'default' && isConnected && !profile) {
    return (
      <Button 
        onClick={handleAuthenticate}
        disabled={isAuthenticating}
        size={size}
        className={className}
      >
        {isAuthenticating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Authenticating...
          </>
        ) : (
          <>
            <Shield className="mr-2 h-4 w-4" />
            Complete Authentication
          </>
        )}
      </Button>
    )
  }

  // Dropdown variant - OnchainKit with auth integration
  return (
    <Wallet>
      <ConnectWallet className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 rounded-lg px-4 py-2 font-medium transition-colors">
        <Avatar className="h-6 w-6" />
        <Name />
      </ConnectWallet>
      
      <WalletDropdown>
        <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
          <Avatar />
          <Name />
          <Address className="text-muted-foreground" />
          <EthBalance />
        </Identity>
        
        {/* Auth Status in Dropdown */}
        <div className="px-4 py-2 border-t border-border">
          {isConnected && !profile && (
            <Button
              onClick={handleAuthenticate}
              disabled={isAuthenticating}
              className="w-full"
              size="sm"
            >
              {isAuthenticating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Complete Authentication
                </>
              )}
            </Button>
          )}
          
          {profile && (
            <div className="text-sm">
              <div className="font-medium text-green-600 mb-1">✅ Authenticated</div>
              <div className="text-muted-foreground text-xs">
                Role: {profile.role} • Type: {profile.auth_type || 'siwe'}
              </div>
            </div>
          )}
          
          {authError && (
            <div className="text-red-500 text-xs mt-1">
              {authError}
            </div>
          )}
        </div>
        
        <WalletDropdownDisconnect />
      </WalletDropdown>
    </Wallet>
  )
}

export default SafeWalletButton
