'use client'

import { useState, useEffect } from 'react'
import { useAccount, useSignMessage, useDisconnect } from 'wagmi'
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
import WalletAuthService, { type WalletAuthResult } from '@/utils/wallet-auth'
import { toast } from 'react-hot-toast'

// Main wallet button component with hydration safety
export function WalletButton() {
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const { disconnect } = useDisconnect()

  // Prevent hydration mismatch by only rendering after mount
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check for existing auth after mount
  useEffect(() => {
    if (mounted) {
      checkExistingAuth()
    }
  }, [mounted])

  // Handle wallet connection and auto-authenticate
  useEffect(() => {
    if (mounted && isConnected && address && !user && !isAuthenticating) {
      handleAutoAuthenticate()
    }
  }, [mounted, isConnected, address, user, isAuthenticating])

  const checkExistingAuth = async () => {
    try {
      const result = await WalletAuthService.getCurrentUser()
      if (result.user && result.profile) {
        setUser(result.user)
        setProfile(result.profile)
      }
    } catch (error) {
      console.error('Error checking auth:', error)
    }
  }

  const handleAutoAuthenticate = async () => {
    if (!address || isAuthenticating) return

    setIsAuthenticating(true)
    
    try {
      // 1. Generate auth message
      const message = WalletAuthService.generateAuthMessage(address)
      
      // 2. Sign message
      toast.loading('Please sign the message in your wallet...')
      const signature = await signMessageAsync({ message })
      toast.dismiss()

      // 3. Authenticate with backend
      toast.loading('Authenticating...')
      const authResult = await WalletAuthService.authenticateWithWallet(
        address,
        signature,
        message
      )

      toast.dismiss()

      if (authResult.error) {
        toast.error(authResult.error)
        return
      }

      if (authResult.user && authResult.profile) {
        toast.success('Successfully authenticated!')
        setUser(authResult.user)
        setProfile(authResult.profile)
      }

    } catch (error: any) {
      toast.dismiss()
      console.error('Authentication error:', error)
      
      if (error.message?.includes('User rejected')) {
        toast.error('Signature cancelled')
      } else {
        toast.error('Authentication failed')
      }
    } finally {
      setIsAuthenticating(false)
    }
  }

  const handleSignOut = async () => {
    await WalletAuthService.signOut()
    disconnect()
    setUser(null)
    setProfile(null)
    toast.success('Signed out successfully')
  }

  // Show loading skeleton during hydration to prevent mismatch
  if (!mounted) {
    return (
      <div className="h-10 w-32 bg-muted animate-pulse rounded-lg"></div>
    )
  }

  // Show loading state during authentication
  if (isConnected && isAuthenticating) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm text-muted-foreground">Authenticating...</span>
      </div>
    )
  }

  // If user is authenticated, show custom profile info
  if (user && profile && isConnected) {
    return (
      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-sm">
          <div className="font-medium text-foreground">{profile.display_name}</div>
          <div className="text-muted-foreground text-xs">
            {profile.wallet_address?.slice(0, 6)}...{profile.wallet_address?.slice(-4)}
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
        >
          Sign Out
        </button>
      </div>
    )
  }

  // Use OnchainKit's Wallet components - only render after hydration
  return (
    <Wallet>
      <ConnectWallet className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 rounded-lg px-4 py-2 font-medium transition-colors">
        Connect Wallet
      </ConnectWallet>
      <WalletDropdown>
        <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
          <Avatar />
          <Name />
          <Address className="text-muted-foreground" />
          <EthBalance />
        </Identity>
        <WalletDropdownDisconnect />
      </WalletDropdown>
    </Wallet>
  )
}

export default WalletButton