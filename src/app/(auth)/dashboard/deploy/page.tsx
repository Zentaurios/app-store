import { DeploymentInterface } from './_components/deployment-interface'
import { getCurrentUser } from '@/lib/auth-server'
import { redirect } from 'next/navigation'

export default async function DeployPage() {
  // Ensure user is authenticated
  const { user, error } = await getCurrentUser()
  
  if (error || !user) {
    redirect('/login')
  }

  return <DeploymentInterface />
}
