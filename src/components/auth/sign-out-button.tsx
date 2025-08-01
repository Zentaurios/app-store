'use client'

import { useState } from 'react'
import { signOut } from '@/app/actions/siwe-auth'
import { Button } from '@/components/ui/button'
import { LogOut, Loader2 } from 'lucide-react'
import { toast } from 'react-hot-toast'

interface SignOutButtonProps {
  variant?: 'default' | 'outline' | 'ghost' | 'secondary'
  size?: 'sm' | 'default' | 'lg'
  className?: string
  showIcon?: boolean
  children?: React.ReactNode
}

export function SignOutButton({ 
  variant = 'ghost',
  size = 'sm', 
  className,
  showIcon = true,
  children
}: SignOutButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleSignOut = async () => {
    setIsLoading(true)
    
    try {
      console.log('👋 Signing out...')
      
      // Call server action to sign out
      await signOut()
      
      // Note: signOut() redirects, so this won't execute
      // But keeping for completeness
      toast.success('Signed out successfully')
      
    } catch (error) {
      console.error('❌ Sign out error:', error)
      toast.error('Failed to sign out')
      setIsLoading(false)
    }
  }

  return (
    <Button
      onClick={handleSignOut}
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          {showIcon && <LogOut className="h-4 w-4" />}
          {children && <span className={showIcon ? 'ml-2' : ''}>{children}</span>}
          {!children && !showIcon && 'Sign Out'}
        </>
      )}
    </Button>
  )
}

export default SignOutButton
