import { getCurrentUser } from '@/lib/auth-server'
import { SiweWalletButton } from './siwe-wallet-button'
import { SignOutButton } from './sign-out-button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface AuthStatusProps {
  showFullProfile?: boolean
  className?: string
}

/**
 * Server component that shows authentication status
 * Uses server-side auth check - no client-side state
 */
export async function AuthStatus({ 
  showFullProfile = false, 
  className 
}: AuthStatusProps) {
  const { user, profile, error } = await getCurrentUser()

  if (!user || !profile) {
    // Not authenticated - show sign in button
    return (
      <div className={className}>
        <SiweWalletButton />
      </div>
    )
  }

  // Authenticated - show user profile and sign out
  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      {showFullProfile && (
        <>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">
              {profile.display_name?.slice(0, 2).toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex flex-col">
            <span className="text-sm font-medium">{profile.display_name}</span>
            <span className="text-xs text-muted-foreground">
              {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
            </span>
          </div>
          
          {profile.role !== 'user' && (
            <Badge variant="secondary" className="text-xs">
              {profile.role}
            </Badge>
          )}
        </>
      )}
      
      {!showFullProfile && (
        <span className="text-sm text-muted-foreground">
          {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
        </span>
      )}
      
      <SignOutButton />
    </div>
  )
}

export default AuthStatus
