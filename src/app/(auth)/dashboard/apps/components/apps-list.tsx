'use client';

import { useState, useTransition } from 'react';
import { App } from '@/types';
import { AppCard } from './app-card';
import { EmptyState } from './empty-state';
import { refreshAppStatus } from '../actions';

interface AppsListProps {
  initialApps: App[];
  userId: string;
  onPreview: (app: App) => void;
}

export function AppsList({ initialApps, userId, onPreview }: AppsListProps) {
  const [apps, setApps] = useState<App[]>(initialApps);
  const [isPending, startTransition] = useTransition();

  const handleRefreshApp = (appId: string) => {
    startTransition(async () => {
      try {
        const refreshedApp = await refreshAppStatus(appId);
        if (refreshedApp) {
          setApps(prevApps => 
            prevApps.map(app => 
              app.id === appId ? refreshedApp : app
            )
          );
        }
      } catch (error) {
        console.error('Error refreshing app:', error);
      }
    });
  };

  return (
    <>
      {/* Conditional Content */}
      {apps.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {apps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              onPreview={onPreview}
              onRefresh={handleRefreshApp}
              isRefreshing={isPending}
            />
          ))}
        </div>
      )}
    </>
  );
}
