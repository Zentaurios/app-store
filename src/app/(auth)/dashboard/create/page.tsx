import { SimplifiedCreateInterface } from './_components/simplified-create-interface';
import { getCurrentUser } from '@/lib/auth-server';
import { redirect } from 'next/navigation';

export default async function CreatePage() {
  // Ensure user is authenticated using our unified auth system
  const { user, error } = await getCurrentUser();
  
  if (error || !user) {
    redirect('/login');
  }

  return <SimplifiedCreateInterface />;
}
