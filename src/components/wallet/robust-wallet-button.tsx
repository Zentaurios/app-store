'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAccount, useDisconnect, useSignMessage } from 'wagmi'
import { useTheme } from 'next-themes'
import { 
  ConnectWallet, 
  Wallet, 
  WalletDropdown, 
  WalletDropdownFundLink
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
import { 
  Loader2, 
  Shield, 
  Wallet as WalletIcon, 
  LayoutDashboard,
  LogOut,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

interface RobustWalletButtonProps {
  showProfile?: boolean
  variant?: 'default' | 'dropdown' | 'compact'
  onAuthSuccess?: () => void
  className?: string
  size?: 'sm' | 'default' | 'lg'
}

export function RobustWalletButton({ 
  showProfile = true, 
  variant = 'dropdown',
  onAuthSuccess,
  className = '',
  size = 'default'
}: RobustWalletButtonProps) {
  const [mounted, setMounted] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [forceRerender, setForceRerender] = useState(0)
  
  const router = useRouter()
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { signMessageAsync } = useSignMessage()
  const { profile, signOut } = useAuth()
  const { theme, resolvedTheme } = useTheme()

  // Mount safety for hydration
  useEffect(() => {
    setMounted(true)
  }, [])

  // Force re-render when auth state or theme changes to fix CSS issues
  useEffect(() => {
    setForceRerender(prev => prev + 1)
  }, [profile?.id, isConnected, theme, resolvedTheme])

  // Aggressive CSS injection for OnchainKit components
  useEffect(() => {
    if (!mounted) return

    const injectOnchainKitStyles = () => {
      const isDark = (theme === 'system' ? 
        window.matchMedia('(prefers-color-scheme: dark)').matches : 
        theme === 'dark') || resolvedTheme === 'dark'

      // Remove existing injected styles
      const existingStyle = document.getElementById('onchainkit-theme-override')
      if (existingStyle) {
        existingStyle.remove()
      }

      // Create new style element
      const style = document.createElement('style')
      style.id = 'onchainkit-theme-override'
      style.innerHTML = `
        /* OnchainKit Dark Mode Override - Injected */
        ${isDark ? `
          [class*="ock"],
          [data-testid*="ock"],
          .wallet-container [class*="ock"],
          .wallet-container [data-testid*="ock"],
          .wallet-container > div,
          .wallet-container div[role="dialog"],
          .wallet-container div[role="menu"],
          .wallet-container [data-radix-popper-content-wrapper],
          .wallet-container [data-radix-popper-content-wrapper] > div {
            background-color: #0a0b0d !important;
            color: #f8fafc !important;
            border-color: #334155 !important;
          }
          
          /* Text color overrides */
          .wallet-container [data-testid*="ock"] *,
          .wallet-container [class*="ock"] * {
            color: #f8fafc !important;
          }
          
          /* Avatar background fix */
          .wallet-container [data-testid="ockAvatar"],
          .wallet-container [class*="avatar"],
          .wallet-container img[alt*="Avatar"],
          .wallet-container [role="img"] {
            background-color: #f8fafc !important;
            border-color: #e2e8f0 !important;
          }
          
          /* Muted text */
          .wallet-container [data-testid="ockAddress"],
          .wallet-container [data-testid="ockEthBalance"] {
            color: #94a3b8 !important;
          }
        ` : `
          [class*="ock"],
          [data-testid*="ock"],
          .wallet-container [class*="ock"],
          .wallet-container [data-testid*="ock"],
          .wallet-container > div,
          .wallet-container div[role="dialog"],
          .wallet-container div[role="menu"],
          .wallet-container [data-radix-popper-content-wrapper],
          .wallet-container [data-radix-popper-content-wrapper] > div {
            background-color: #ffffff !important;
            color: #0a0b0d !important;
            border-color: #e2e8f0 !important;
          }
          
          /* Text color overrides */
          .wallet-container [data-testid*="ock"] *,
          .wallet-container [class*="ock"] * {
            color: #0a0b0d !important;
          }
          
          /* Avatar background fix */
          .wallet-container [data-testid="ockAvatar"],
          .wallet-container [class*="avatar"],
          .wallet-container img[alt*="Avatar"],
          .wallet-container [role="img"] {
            background-color: #f1f5f9 !important;
            border-color: #e2e8f0 !important;
          }
          
          /* Muted text */
          .wallet-container [data-testid="ockAddress"],
          .wallet-container [data-testid="ockEthBalance"] {
            color: #64748b !important;
          }
        `}
      `
      
      document.head.appendChild(style)
    }

    // Inject styles immediately
    injectOnchainKitStyles()

    // Re-inject after any DOM changes (for when OnchainKit re-renders)
    const observer = new MutationObserver((mutations) => {
      const hasOnchainKitChanges = mutations.some(mutation => 
        Array.from(mutation.addedNodes).some(node => 
          node instanceof Element && (
            node.querySelector('[class*="ock"]') || 
            node.querySelector('[data-testid*="ock"]') ||
            node.classList?.toString().includes('ock')
          )
        )
      )
      
      if (hasOnchainKitChanges) {
        setTimeout(injectOnchainKitStyles, 100)
      }
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true
    })

    return () => {
      observer.disconnect()
      const styleEl = document.getElementById('onchainkit-theme-override')
      if (styleEl) styleEl.remove()
    }
  }, [mounted, theme, resolvedTheme, isConnected, profile])

  // Authentication handler
  const handleAuthenticate = async () => {
    if (!address || isAuthenticating || profile) return

    setIsAuthenticating(true)
    setAuthError(null)
    
    try {
      toast.loading('Please sign the message in your wallet...', { id: 'auth-loading' })
      
      const authModule = await import('@/app/actions/siwe-auth')
      const { generateSiweMessage, authenticateWithSiwe } = authModule
      
      const messageResult = await generateSiweMessage(address, window.location.host)
      if (!messageResult.success) {
        throw new Error(messageResult.error || 'Failed to generate message')
      }

      const signature = await signMessageAsync({
        message: messageResult.message!
      })

      const authResult = await authenticateWithSiwe(
        messageResult.message!,
        signature,
        address,
        window.location.host
      )

      if (!authResult.success) {
        throw new Error(authResult.error || 'Authentication failed')
      }

      toast.dismiss('auth-loading')
      toast.success('🎉 Successfully authenticated!')
      
      if (onAuthSuccess) {
        onAuthSuccess()
      }
    } catch (error: unknown) {
      toast.dismiss('auth-loading')
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed'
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

  // Sign out handler
  const handleSignOut = async () => {
    try {
      await signOut()
      disconnect()
      toast.success('Signed out successfully')
      // Force re-render after sign out
      setTimeout(() => setForceRerender(prev => prev + 1), 500)
    } catch (error) {
      console.error('Sign out error:', error)
      disconnect()
      toast.error('Sign out partially failed')
    }
  }

  const handleDashboardClick = () => {
    router.push('/dashboard')
  }

  // Custom action button component
  const ActionButton = ({ 
    onClick, 
    icon: Icon, 
    children
  }: {
    onClick: () => void
    icon: React.ComponentType<{ className?: string }>
    children: React.ReactNode
  }) => (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus:bg-muted focus:outline-none disabled:pointer-events-none disabled:opacity-50 text-left"
      type="button"
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <span>{children}</span>
    </button>
  )

  // Loading skeleton during hydration
  if (!mounted) {
    return <div className="h-10 w-32 bg-muted animate-pulse rounded-lg" />
  }

  // Loading state during authentication
  if (isAuthenticating) {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Authenticating...</span>
      </div>
    )
  }

  // Authenticated state with profile (non-dropdown variants)
  if (profile && showProfile && variant !== 'dropdown') {
    return (
      <div className="flex items-center gap-3 bg-background">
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
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    )
  }

  // Compact variant for login flows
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

  // Default variant fallbacks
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

  // Enhanced dropdown variant - key includes forceRerender to fix hydration issues
  return (
    <div 
      key={`wallet-${forceRerender}-${isConnected}-${!!profile}`}
      className="wallet-container"
      data-theme-override="active"
    >
      <Wallet>
        <ConnectWallet className="wallet-button-responsive">
          <Avatar className="h-6 w-6" />
          <Name />
        </ConnectWallet>
        
        <WalletDropdown className="wallet-dropdown-responsive">
          <Identity 
            className="px-4 pt-3 pb-2 border-b border-border" 
            hasCopyAddressOnClick
          >
            <Avatar />
            <Name className="font-medium" />
            <Address className="text-muted-foreground" />
            <EthBalance className="text-muted-foreground" />
          </Identity>
          
          <div className="px-4 py-3 border-b border-border">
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
              <div className="text-sm space-y-1">
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <CheckCircle className="h-3 w-3" />
                  <span className="font-medium">Authenticated</span>
                </div>
                <div className="text-muted-foreground text-xs">
                  Role: {profile.role} • Type: {profile.auth_type || 'siwe'}
                </div>
              </div>
            )}
            
            {authError && (
              <div className="flex items-center gap-2 text-destructive text-xs mt-2">
                <AlertCircle className="h-3 w-3" />
                <span>{authError}</span>
              </div>
            )}
          </div>

          <div className="py-1">
            <ActionButton onClick={handleDashboardClick} icon={LayoutDashboard}>
              Dashboard
            </ActionButton>
            
            <WalletDropdownFundLink 
              className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
              text="Fund Wallet"
            />
            
            <ActionButton onClick={handleSignOut} icon={LogOut}>
              Sign Out
            </ActionButton>
          </div>
        </WalletDropdown>
      </Wallet>
    </div>
  )
}

export default RobustWalletButton