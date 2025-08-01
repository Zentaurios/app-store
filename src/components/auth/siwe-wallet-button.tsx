'use client'

import { useState } from 'react'
import { useAccount, useSignMessage } from 'wagmi'
import { generateSiweMessage, authenticateWithSiwe } from '@/app/actions/siwe-auth'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'
import { Loader2, Shield, Wallet } from 'lucide-react'

interface SiweWalletButtonProps {
  onSuccess?: () => void
  className?: string
  variant?: 'default' | 'outline' | 'secondary'
  size?: 'sm' | 'default' | 'lg'
}

export function SiweWalletButton({ 
  onSuccess, 
  className,
  variant = 'default',
  size = 'default'
}: SiweWalletButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()

  const handleSiweAuth = async () => {
    if (!address || !isConnected) {
      toast.error('Please connect your wallet first')
      return
    }

    setIsLoading(true)
    
    try {
      console.log('🔐 Starting SIWE authentication for:', address)
      
      // 1. Generate SIWE message
      const domain = window.location.host
      console.log('📝 Generating SIWE message for domain:', domain)
      
      const messageResult = await generateSiweMessage(address, domain)
      
      if (!messageResult.success || !messageResult.message) {
        throw new Error(messageResult.error || 'Failed to generate authentication message')
      }

      console.log('✅ SIWE message generated successfully')

      // 2. Sign message with wallet
      console.log('✍️ Requesting signature from wallet...')
      
      const signature = await signMessageAsync({
        message: messageResult.message
      })

      console.log('✅ Message signed by wallet')

      // 3. Verify signature and create session
      console.log('🔒 Verifying signature and creating session...')
      
      const authResult = await authenticateWithSiwe(
        messageResult.message,
        signature,
        address,
        domain
      )

      if (!authResult.success) {
        throw new Error(authResult.error || 'Authentication failed')
      }

      console.log('✅ SIWE authentication completed successfully')
      
      toast.success('Successfully signed in with Ethereum!')
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess()
      } else {
        // Default redirect to dashboard
        window.location.href = authResult.redirectTo || '/dashboard'
      }
      
    } catch (error) {
      console.error('❌ SIWE authentication error:', error)
      
      // User-friendly error messages
      let errorMessage = 'Authentication failed'
      
      if (error instanceof Error) {
        if (error.message.includes('User rejected')) {
          errorMessage = 'Signature cancelled'
        } else if (error.message.includes('expired')) {
          errorMessage = 'Authentication message expired, please try again'
        } else if (error.message.includes('domain') || error.message.includes('phishing')) {
          errorMessage = 'Security error - please ensure you\'re on the correct website'
        } else if (error.message.includes('chain')) {
          errorMessage = 'Please connect to Base network'
        } else {
          errorMessage = error.message
        }
      }
      
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isConnected) {
    return (
      <Button 
        disabled
        variant="outline"
        size={size}
        className={className}
      >
        <Wallet className="mr-2 h-4 w-4" />
        Connect Wallet First
      </Button>
    )
  }

  return (
    <Button 
      onClick={handleSiweAuth}
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
    >
      {isLoading ? (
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

export default SiweWalletButton
