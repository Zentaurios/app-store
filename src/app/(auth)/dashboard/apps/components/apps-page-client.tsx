'use client';

import { useState, Suspense } from 'react';
import { App } from '@/types';
import { AppsList } from './apps-list';
import { AppsLoading } from './apps-loading';
import { AppPreviewModal } from './app-preview-modal';

interface AppsPageClientProps {
  initialApps: App[];
  userId: string;
}

export function AppsPageClient({ initialApps, userId }: AppsPageClientProps) {
  // Modal state managed at this level - outside Suspense boundary
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const handlePreview = (app: App) => {
    setSelectedApp(app);
    setIsPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    setSelectedApp(null);
  };

  return (
    <>
      {/* Apps List with Suspense */}
      <Suspense fallback={<AppsLoading />}>
        <AppsList 
          initialApps={initialApps} 
          userId={userId}
          onPreview={handlePreview}
        />
      </Suspense>

      {/* ALWAYS RENDERED MODAL - Outside Suspense boundary */}
      <AppPreviewModal
        app={selectedApp}
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
      />
    </>
  );
}
