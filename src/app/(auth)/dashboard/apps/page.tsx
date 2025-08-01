import { getCurrentUser } from '@/lib/auth-server';
import { getUserApps } from './actions';
import { DebugTools } from './components/debug-tools';
import { AppsPageClient } from './components/apps-page-client';
import { redirect } from 'next/navigation';

export default async function AppsPage() {
  const { user } = await getCurrentUser();
  
  if (!user) {
    redirect('/login');
  }

  const apps = await getUserApps(user.id);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Your Apps</h1>
              <p className="text-muted-foreground">
                Manage and preview your generated mini apps
              </p>
            </div>
            
            {/* Debug Tools */}
            <DebugTools show={process.env.NODE_ENV === 'development'} />
          </div>
        </div>

        {/* Apps List with Modal State Management */}
        <AppsPageClient initialApps={apps} userId={user.id} />
      </div>
    </div>
  );
}
