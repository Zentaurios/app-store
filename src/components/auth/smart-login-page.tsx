'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAccount, useSignMessage } from 'wagmi'
import { toast } from 'react-hot-toast'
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
  EthBalance,
  getNames,
  getName,
  getAddress
} from '@coinbase/onchainkit/identity'
import { base } from 'viem/chains'
import { http } from 'viem'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { 
  Shield, 
  AlertCircle, 
  ArrowLeft, 
  Loader2, 
  CheckCircle,
  Sparkles,
  Zap,
  Code,
  Globe
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

type AuthState = 'loading' | 'unauthenticated' | 'authenticated-non-creator' | 'authenticated-creator'

interface CreatorFormData {
  displayName: string
  username: string
  bio: string
  website?: string
}

export function SmartLoginPage() {
  const [mounted, setMounted] = useState(false)
  const [authState, setAuthState] = useState<AuthState>('loading')
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [isActivatingCreator, setIsActivatingCreator] = useState(false)
  const [creatorForm, setCreatorForm] = useState<CreatorFormData>({
    displayName: '',
    username: '',
    bio: '',
    website: ''
  })
  const [ensNames, setEnsNames] = useState<(string | null)[]>([])
  const [isLoadingEns, setIsLoadingEns] = useState(false)
  
  const { profile, refreshAuth } = useAuth()
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const redirectPath = searchParams.get('redirect') || '/dashboard'
  const errorMessage = searchParams.get('error')

  // Determine auth state
  useEffect(() => {
    if (!mounted) return
    
    if (profile) {
      if (profile.is_creator) {
        setAuthState('authenticated-creator')
        // Auto-redirect creators to dashboard
        router.push(redirectPath)
      } else {
        setAuthState('authenticated-non-creator')
        // Pre-fill form with profile data if available
        setCreatorForm({
          displayName: profile.display_name || '',
          username: profile.username || '',
          bio: profile.creator_bio || '',
          website: profile.creator_portfolio_url || ''
        })
      }
    } else {
      setAuthState('unauthenticated')
    }
  }, [profile, mounted, router, redirectPath])

  // Mount safety
  useEffect(() => {
    setMounted(true)
  }, [])

  // Fetch ENS names for the connected wallet
  const fetchEnsNames = useCallback(async () => {
    if (!address) {
      console.log('❌ No address provided for ENS lookup')
      return
    }
    
    console.log('🔍 Fetching ENS names for address:', address)
    setIsLoadingEns(true)
    
    try {
      const foundNames: string[] = []
      
      // Method 1: Fetch ENS names from mainnet using getNames (batch request)
      try {
        console.log('🌐 Fetching ENS names from mainnet...')
        const ensNames = await getNames({ addresses: [address] })
        console.log('✅ ENS mainnet result:', ensNames)
        
        if (ensNames && ensNames.length > 0 && ensNames[0]) {
          foundNames.push(ensNames[0])
        }
      } catch (ensError) {
        console.warn('⚠️ ENS mainnet lookup failed:', ensError)
        // Continue to next method
      }
      
      // Method 2: Fetch Basenames from Base chain using getNames
      try {
        console.log('🔵 Fetching Basenames from Base chain...')
        const baseNames = await getNames({ 
          addresses: [address], 
          chain: base 
        })
        console.log('✅ Base chain result:', baseNames)
        
        if (baseNames && baseNames.length > 0 && baseNames[0]) {
          foundNames.push(baseNames[0])
        }
      } catch (baseError) {
        console.warn('⚠️ Base chain lookup failed:', baseError)
        
        // Check for specific error types
        if (baseError instanceof Error) {
          if (baseError.message.includes('401') || baseError.message.includes('Unauthorized')) {
            console.error('❌ OnchainKit API Key Error: Missing RPC permissions')
            toast.error('API key missing RPC permissions. Please update API key permissions in Coinbase Developer Portal.')
            return
          } else if (baseError.message.includes('403') || baseError.message.includes('Forbidden')) {
            console.error('❌ OnchainKit API Permissions Error')
            toast.error('OnchainKit API permissions error. Please check your API key permissions.')
            return
          }
        }
      }
      
      // Method 3: Try individual getName for Base chain (fallback)
      try {
        console.log('🔄 Trying individual getName for Base chain...')
        const baseName = await getName({ address, chain: base })
        console.log('✅ Individual Base getName result:', baseName)
        
        if (baseName && !foundNames.includes(baseName)) {
          foundNames.push(baseName)
        }
      } catch (individualError) {
        console.warn('⚠️ Individual Base getName failed:', individualError)
        // This is a fallback, so don't show error to user
      }
      
      // Method 4: Fallback using direct contract calls (if OnchainKit fails)
      if (foundNames.length === 0) {
        try {
          console.log('🔄 Trying direct viem/wagmi approach as fallback...')
          // This uses the public RPC endpoints we configured in wagmi
          const { createPublicClient } = await import('viem')
          
          const publicClient = createPublicClient({
            chain: base,
            transport: http('https://mainnet.base.org')
          })
          
          // Try to resolve using the public client
          console.log('🛜 Using direct public client for Base names...')
          // Note: This would require implementing the name resolution contract calls directly
          // For now, we'll log that this fallback was attempted
          console.log('📋 Direct resolution attempted but not implemented yet')
          
        } catch (directError) {
          console.warn('⚠️ Direct resolution fallback failed:', directError)
        }
      }
      
      // Remove duplicates and filter out null/undefined
      const uniqueNames = [...new Set(foundNames)]
        .filter((name): name is string => {
          return typeof name === 'string' && name.length > 0 && name !== 'null'
        })
      
      console.log('📋 Final unique names found:', uniqueNames)
      console.log('📊 Total names count:', uniqueNames.length)
      
      setEnsNames(uniqueNames)
      
      if (uniqueNames.length > 0) {
        console.log('🎉 Successfully found names for wallet:', uniqueNames)
        toast.success(`Found ${uniqueNames.length} name(s): ${uniqueNames.join(', ')}`)
      } else {
        console.log('📭 No ENS or Basename found for this wallet')
        toast('No ENS or Basename found for this wallet')
      }
      
    } catch (error) {
      console.error('❌ Critical error in fetchEnsNames:', error)
      
      // Handle different error types
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          toast.error('Network error: Please check your internet connection')
        } else if (error.message.includes('timeout')) {
          toast.error('Request timeout: Please try again')
        } else {
          toast.error(`Error fetching names: ${error.message}`)
        }
      } else {
        toast.error('Unknown error occurred while fetching names')
      }
    } finally {
      setIsLoadingEns(false)
      console.log('🏁 fetchEnsNames completed')
    }
  }, [address])

  // Handle SIWE authentication
  const handleSiweAuth = useCallback(async () => {
    if (!address) return
    
    setIsAuthenticating(true)
    
    try {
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

      console.log('✅ SIWE authentication successful!')
      toast.success('🎉 Authentication successful!')
      
      // Refresh auth context to get updated profile
      await refreshAuth()
      
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed'
      console.error('❌ Authentication error:', errorMessage)
      
      if (errorMessage.includes('User rejected') || errorMessage.includes('User denied')) {
        toast.error('Signature cancelled - please try again')
      } else {
        toast.error('Authentication failed - please try again')
      }
    } finally {
      setIsAuthenticating(false)
    }
  }, [address, signMessageAsync, refreshAuth]) // Dependencies for useCallback

  // Helper functions for ENS name management
  const validateEnsName = useCallback((name: string): boolean => {
    if (!name.includes('.')) return true // Regular names are always valid
    
    // Check if the name is in our verified ENS list
    return ensNames.some(ensName => ensName === name)
  }, [ensNames])

  const applyEnsToDisplayName = useCallback((ensName: string) => {
    setCreatorForm(prev => ({ ...prev, displayName: ensName }))
    toast.success(`Applied ${ensName} as display name`)
  }, [])

  const applyEnsToUsername = useCallback((ensName: string) => {
    // Remove .eth or .base.eth suffix for username
    const username = ensName.replace(/\.(eth|base\.eth)$/i, '')
    setCreatorForm(prev => ({ ...prev, username }))
    toast.success(`Applied ${username} as username`)
  }, [])

  // Fetch ENS names when wallet connects
  useEffect(() => {
    if (address && mounted && authState === 'authenticated-non-creator') {
      fetchEnsNames()
    }
  }, [address, mounted, authState, fetchEnsNames])

  // Auto-authenticate when wallet connects (for unauthenticated users)
  useEffect(() => {
    if (
      isConnected && 
      address && 
      !profile && 
      !isAuthenticating && 
      mounted && 
      authState === 'unauthenticated'
    ) {
      console.log('🔗 Wallet connected, starting SIWE authentication...')
      handleSiweAuth()
    }
  }, [isConnected, address, profile, isAuthenticating, mounted, authState, handleSiweAuth])

  const handleCreatorActivation = async () => {
    if (!profile) return
    
    // Validate form
    if (!creatorForm.displayName.trim() || !creatorForm.username.trim()) {
      toast.error('Please fill in all required fields')
      return
    }
    
    // Validate ENS names
    if (!validateEnsName(creatorForm.displayName)) {
      toast.error('ENS names can only be used if they belong to your wallet. Click "Use ENS" to add verified names.')
      return
    }
    
    if (!validateEnsName(creatorForm.username)) {
      toast.error('ENS names can only be used if they belong to your wallet. Click "Use ENS" to add verified names.')
      return
    }
    
    setIsActivatingCreator(true)
    
    try {
      const authModule = await import('@/app/actions/siwe-auth')
      const { activateCreatorStatus } = authModule
      
      const result = await activateCreatorStatus({
        displayName: creatorForm.displayName.trim(),
        username: creatorForm.username.trim(),
        bio: creatorForm.bio.trim(),
        website: creatorForm.website?.trim()
      })
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to activate creator status')
      }
      
      console.log('✅ Creator activation successful, refreshing auth...')
      toast.success('🚀 Creator status activated!')
      
      // Refresh auth context and wait for it to complete
      await refreshAuth()
      
      // Add a small delay to ensure auth context updates
      await new Promise(resolve => setTimeout(resolve, 500))
      
      console.log('🔄 Auth refreshed, checking auth state...')
      
      // Double-check auth state before redirect
      let retries = 0
      const maxRetries = 5
      
      while (retries < maxRetries) {
        await refreshAuth()
        
        // Wait a bit for state to update
        await new Promise(resolve => setTimeout(resolve, 200))
        
        // Check if auth context shows user as creator
        const authModule = await import('@/app/actions/siwe-auth')
        const { getCurrentSessionAction } = authModule
        const session = await getCurrentSessionAction()
        
        if (session.success && session.profile?.is_creator) {
          console.log('✅ Auth state confirmed - user is creator, redirecting...')
          router.push(redirectPath)
          return
        }
        
        retries++
        console.log(`🔄 Auth state not ready yet, retry ${retries}/${maxRetries}...`)
      }
      
      // If we get here, something went wrong
      console.warn('⚠️ Creator activation succeeded but auth state not updating, forcing refresh...')
      window.location.href = redirectPath // Force a full page refresh
      
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to activate creator status'
      console.error('❌ Creator activation error:', errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsActivatingCreator(false)
    }
  }

  // Loading state during hydration
  if (!mounted || authState === 'loading') {
    return (
      <div className="container-full py-16">
        <div className="max-w-md mx-auto text-center">
          <div className="animate-pulse space-y-4">
            <div className="w-20 h-20 mx-auto bg-muted rounded-full"></div>
            <div className="h-8 bg-muted rounded mx-auto w-3/4"></div>
            <div className="h-4 bg-muted rounded mx-auto w-full"></div>
            <div className="h-12 bg-muted rounded mx-auto w-48"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container-full py-16">
        <div className="max-w-md mx-auto">
          
          {/* UNAUTHENTICATED STATE - Show wallet connection */}
          {authState === 'unauthenticated' && (
            <>
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 mx-auto mb-6 bg-primary/10 rounded-full flex items-center justify-center">
                  <Shield className="w-10 h-10 text-primary" />
                </div>
                
                <h1 className="text-3xl font-bold mb-4">Welcome to Base App Store</h1>
                <p className="text-muted-foreground">
                  Connect your wallet to access creator features and deploy apps on Base.
                </p>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm">{errorMessage}</span>
                  </div>
                </div>
              )}

              {/* Wallet Connection */}
              <div className="p-6 border rounded-lg bg-card">
                <div className="text-center space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {isAuthenticating 
                      ? "Authenticating with Sign-In with Ethereum..."
                      : !isConnected 
                      ? "Connect your wallet to get started"
                      : "Connected! Completing authentication..."
                    }
                  </p>
                  
                  <div className="flex justify-center">
                    {isAuthenticating ? (
                      <div className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authenticating...</span>
                      </div>
                    ) : (
                      <Wallet>
                        <ConnectWallet className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 rounded-lg px-6 py-3 font-medium transition-colors min-w-[200px]">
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
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* AUTHENTICATED NON-CREATOR STATE - Show creator signup */}
          {authState === 'authenticated-non-creator' && (
            <>
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                
                <h1 className="text-3xl font-bold mb-4">Become a Creator</h1>
                <p className="text-muted-foreground">
                  You&#39;re authenticated! Complete your creator profile to start building on Base.
                </p>
              </div>

              {/* Creator Form */}
              <div className="space-y-6">
                <div className="p-6 border rounded-lg bg-card">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Display Name *
                      </label>
                      <div className="space-y-2">
                        <Input
                          value={creatorForm.displayName}
                          onChange={(e) => setCreatorForm(prev => ({ ...prev, displayName: e.target.value }))}
                          placeholder="Your public display name"
                          disabled={isActivatingCreator}
                        />
                        {ensNames.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {ensNames.map((ensName, index) => (
                              <Button
                                key={index}
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => applyEnsToDisplayName(ensName!)}
                                disabled={isActivatingCreator}
                                className="text-xs"
                              >
                                Use {ensName}
                              </Button>
                            ))}
                          </div>
                        )}
                        {/* DEBUG: Always show these buttons until ENS works */}
                        {address && authState === 'authenticated-non-creator' && (
                          <div className="flex gap-2 mt-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                console.log('🔥 DEBUG: Environment Variables Check')
                                console.log('💡 CLIENT Key:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY)
                                console.log('💡 OLD API Key:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY)
                                console.log('🌐 Environment:', process.env.NODE_ENV)
                                console.log('🔍 Current address:', address)
                                
                                // Show user-friendly toast
                                const clientKey = process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY
                                const oldKey = process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY
                                toast(`CLIENT: ${clientKey ? clientKey.slice(0,8) + '...' : 'MISSING'} | OLD: ${oldKey ? oldKey.slice(0,8) + '...' : 'MISSING'}`)
                              }}
                              className="text-xs"
                            >
                              Debug Env
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  console.log('🧪 Testing OnchainKit directly...')
                                  const resolvedAddr = await getAddress({ name: 'vitalik.eth' })
                                  console.log('✅ vitalik.eth test success:', resolvedAddr)
                                  toast.success(`OnchainKit works: ${resolvedAddr?.slice(0,8)}...`)
                                } catch (error) {
                                  console.error('❌ OnchainKit test failed:', error)
                                  toast.error(`OnchainKit failed: ${error instanceof Error ? error.message.slice(0,50) : 'Unknown'}`)
                                }
                              }}
                              className="text-xs"
                            >
                              Test OnchainKit
                            </Button>
                          </div>
                        )}
                        {isLoadingEns && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Loading ENS names...</span>
                          </div>
                        )}
                        {/* Debug buttons for troubleshooting - Always show for now */}
                        {address && authState === 'authenticated-non-creator' && (
                          <div className="flex gap-2 mt-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                console.log('💡 OnchainKit CLIENT Key Check:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY ? 'Present' : 'Missing')
                                console.log('💡 OnchainKit CLIENT Key Value:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY)
                                console.log('💡 OnchainKit API Key Check:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY ? 'Present' : 'Missing')
                                console.log('💡 OnchainKit API Key Value:', process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY)
                                console.log('🔍 Current address:', address)
                                console.log('🌐 Environment:', process.env.NODE_ENV)
                                toast(`Client Key: ${process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY ? 'Configured' : 'Missing'}`)
                              }}
                              className="text-xs"
                            >
                              Debug Keys
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                try {
                                  console.log('🧪 Testing manual address resolution...')
                                  const resolvedAddr = await getAddress({ name: 'vitalik.eth' })
                                  console.log('✅ vitalik.eth resolves to:', resolvedAddr)
                                  toast.success(`vitalik.eth test: ${resolvedAddr}`)
                                } catch (error) {
                                  console.error('❌ Manual test failed:', error)
                                  toast.error(`Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
                                }
                              }}
                              className="text-xs"
                            >
                              Test OnchainKit
                            </Button>
                          </div>
                        )}
                        {/* Debug buttons for testing */}
                        {address && authState === 'authenticated-non-creator' && process.env.NODE_ENV === 'development' && (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={fetchEnsNames}
                              disabled={isLoadingEns}
                              className="text-xs"
                            >
                              {isLoadingEns ? 'Loading...' : 'Refresh ENS Names'}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Username *
                      </label>
                      <div className="space-y-2">
                        <Input
                          value={creatorForm.username}
                          onChange={(e) => setCreatorForm(prev => ({ ...prev, username: e.target.value }))}
                          placeholder="unique_username"
                          disabled={isActivatingCreator}
                        />
                        {ensNames.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {ensNames.map((ensName, index) => {
                              const username = ensName!.replace(/\.(eth|base\.eth)$/i, '')
                              return (
                                <Button
                                  key={index}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => applyEnsToUsername(ensName!)}
                                  disabled={isActivatingCreator}
                                  className="text-xs"
                                >
                                  Use {username}
                                </Button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Bio
                      </label>
                      <Textarea
                        value={creatorForm.bio}
                        onChange={(e) => setCreatorForm(prev => ({ ...prev, bio: e.target.value }))}
                        placeholder="Tell others about yourself and what you build..."
                        rows={3}
                        disabled={isActivatingCreator}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Website
                      </label>
                      <Input
                        value={creatorForm.website}
                        onChange={(e) => setCreatorForm(prev => ({ ...prev, website: e.target.value }))}
                        placeholder="https://your-website.com"
                        type="url"
                        disabled={isActivatingCreator}
                      />
                    </div>
                  </div>
                </div>

                {/* ENS Notice */}
                {ensNames.length === 0 && !isLoadingEns && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span className="font-medium text-amber-900 dark:text-amber-100 text-sm">ENS Name Support</span>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-200">
                      If you have an ENS name or Basename associated with this wallet, we&#39;ll detect it and you can use it as your display name or username.
                    </p>
                  </div>
                )}

                {/* Creator Benefits */}
                <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-3">Creator Benefits</h3>
                  <div className="space-y-2 text-sm text-blue-700 dark:text-blue-200">
                    <div className="flex items-center gap-2">
                      <Code className="w-4 h-4" />
                      <span>Deploy and manage onchain applications</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      <span>Access to Base ecosystem tools</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4" />
                      <span>Showcase your work to the community</span>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                <Button
                  onClick={handleCreatorActivation}
                  disabled={isActivatingCreator || !creatorForm.displayName.trim() || !creatorForm.username.trim()}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {isActivatingCreator ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Activating Creator Status...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Become a Creator
                    </>
                  )}
                </Button>
              </div>
            </>
          )}

          {/* AUTHENTICATED CREATOR STATE - Show success and redirect */}
          {authState === 'authenticated-creator' && (
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-6 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
              
              <h1 className="text-3xl font-bold mb-4">Welcome Back, Creator!</h1>
              <p className="text-muted-foreground mb-6">
                Redirecting you to your dashboard...
              </p>
              
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Loading dashboard...</span>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="mt-8 space-y-4">
            <Button
              onClick={() => router.push('/')}
              variant="outline"
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
            
            {/* Redirect Info */}
            {redirectPath && redirectPath !== '/dashboard' && (
              <div className="p-3 bg-muted rounded-lg text-sm text-center">
                <p className="text-muted-foreground">
                  After setup, you&#39;ll be redirected to: <span className="font-mono text-foreground">{redirectPath}</span>
                </p>
              </div>
            )}
          </div>

          {/* SIWE Benefits */}
          <div className="mt-8 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-primary" />
              <span className="font-medium text-sm">Secure Authentication</span>
            </div>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>• Sign-In with Ethereum (EIP-4361)</li>
              <li>• No passwords or personal data required</li>
              <li>• Cryptographically secure</li>
              <li>• One signature, complete access</li>
            </ul>
          </div>

          {/* Legal */}
          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              By using this service, you agree to our{' '}
              <a href="/terms" className="text-primary hover:underline">Terms</a>
              {' '}and{' '}
              <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SmartLoginPage
