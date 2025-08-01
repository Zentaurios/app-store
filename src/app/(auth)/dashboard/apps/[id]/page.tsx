import { getCurrentUser } from '@/lib/auth-server';
import { getAppById } from '../actions';
import { redirect, notFound } from 'next/navigation';
import { AppDetailsClient } from './components/app-details-client';

interface AppPageProps {
  params: Promise<{ id: string }>;
}

export default async function AppPage({ params }: AppPageProps) {
  const { id } = await params;
  const { user } = await getCurrentUser();
  
  if (!user) {
    redirect('/login');
  }

  try {
    const app = await getAppById(id, user.id);
    
    if (!app) {
      notFound();
    }

    return (
      <div className="container mx-auto px-4 py-8">
        <AppDetailsClient app={app} userId={user.id} />
      </div>
    );
  } catch (error) {
    console.error('Error fetching app:', error);
    notFound();
  }
}