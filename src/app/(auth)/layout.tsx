import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth-server'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Server-side authentication check using SIWE
  const { user, profile, error } = await getCurrentUser()
  
  // Redirect to login if not authenticated
  if (!user || !profile) {
    const errorParam = error ? `?error=${encodeURIComponent(error)}` : ''
    redirect(`/login${errorParam}`)
  }
  
  // Note: Creator status check is now handled by middleware
  // If user reaches here, they are authenticated and have creator access
  
  return (
    <div className="min-h-screen">
      {children}
    </div>
  )
}
