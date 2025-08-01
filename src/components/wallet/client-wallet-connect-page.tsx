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
  EthBalance 
} from '@coinbase/onchainkit/identity'
import { Button } from '@/components/ui/button'
import { Shield, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

export function ClientWalletConnectPage() {
  const [mounted, setMounted] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  
  const { profile } = useAuth()
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const redirectPath = searchParams.get('redirect') || '/dashboard'
  const errorMessage = searchParams.get('error')

  // Mount safety
  useEffect(() => {
    setMounted(true)
  }, [])

  // Handle successful authentication - redirect to dashboard
  const handleAuthSuccess = useCallback(() => {
    console.log('🎉 Auth success!')
    toast.success('🎉 Authentication successful!', { duration: 2000 })
    router.push('/dashboard')
  }, [router])

  // Auto-redirect only if already authenticated and no error message
  useEffect(() => {
    if (profile && mounted && !errorMessage) {
      handleAuthSuccess()
    }
  }, [profile, mounted, errorMessage, handleAuthSuccess])

  // Auto-authenticate for creator signin (only when explicitly requested)
  useEffect(() => {
    // Only auto-authenticate if coming from a creator route redirect or explicit login request
    const shouldAutoAuth = redirectPath.startsWith('/dashboard') || 
                          redirectPath.startsWith('/create') ||
                          redirectPath.includes('auth') ||
                          searchParams.get('auth') === 'required'
    
    if (isConnected && address && !profile && !isAuthenticating && mounted && shouldAutoAuth) {
      console.log('🔗 Wallet connected, starting Creator SIWE authentication...')
      setIsAuthenticating(true)
      
      // Automatically trigger SIWE authentication for creator access
      const authenticate = async () => {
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

          // Success! The useAuth context will update and trigger redirect
          console.log('✅ SIWE authentication successful!')
          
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
      }
      
      authenticate()
    }
  }, [isConnected, address, profile, isAuthenticating, mounted, signMessageAsync, redirectPath, searchParams])

  // Loading state during hydration
  if (!mounted) {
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
    <div className="container-full py-16">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 bg-primary/10 rounded-full flex items-center justify-center">
            <Shield className="w-10 h-10 text-primary" />
          </div>
          
          <h1 className="text-3xl font-bold mb-4">Creator Sign In</h1>
          <p className="text-muted-foreground">
            Sign in as a Creator to build, deploy, and manage apps on Base.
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

        {/* Wallet Authentication - TRUE ONE SIGNATURE */}
        <div className="p-6 border rounded-lg bg-card">
          <div className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              {isAuthenticating 
                ? "Signing in as Creator..."
                : !isConnected 
                ? "Connect your wallet to access creator features"
                : profile
                ? "Successfully authenticated as Creator!"
                : "Connected! Click to complete Creator authentication"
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
                    {isConnected ? (profile ? 'Creator Authenticated' : 'Complete Creator Sign-In') : 'Connect Wallet'}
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
            
            {profile && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-sm text-green-700 dark:text-green-300">
                  ✅ Successfully authenticated! Redirecting to dashboard...
                </p>
              </div>
            )}
          </div>
        </div>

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
                After authentication, you&#39;ll be redirected to: <span className="font-mono text-foreground">{redirectPath}</span>
              </p>
            </div>
          )}
        </div>

        {/* SIWE Benefits */}
        <div className="mt-8 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-medium text-sm">Why Sign-In with Ethereum?</span>
          </div>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>• Cryptographically secure authentication</li>
            <li>• No passwords or personal data required</li>
            <li>• EIP-4361 standard compliance</li>
            <li>• One signature for complete authentication</li>
          </ul>
        </div>

        {/* Legal */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            By authenticating, you agree to our{' '}
            <a href="/terms" className="text-primary hover:underline">Terms</a>
            {' '}and{' '}
            <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ClientWalletConnectPage