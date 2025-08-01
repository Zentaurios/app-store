'use client';

import { Badge } from '@/components/ui/badge';
import { Sparkles, Smartphone, Monitor, Globe } from 'lucide-react';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type Status = 'idle' | 'generating' | 'completed' | 'failed';

interface LivePreviewProps {
  demoUrl?: string;
  status: Status;
  platform: Platform;
}

const PLATFORM_FRAMES = {
  'base-app': {
    name: 'Web Browser',
    icon: Globe,
    width: '100%',
    height: '100%',
    className: 'rounded-lg'
  },
  'farcaster': {
    name: 'Farcaster Frame',
    icon: Sparkles,
    width: '350px',
    height: '525px',
    className: 'rounded-lg mx-auto'
  },
  'telegram': {
    name: 'Telegram Mini App',
    icon: Smartphone,
    width: '375px',
    height: '600px',
    className: 'rounded-2xl mx-auto border-8 border-gray-800'
  },
  'pwa': {
    name: 'Progressive Web App',
    icon: Monitor,
    width: '100%',
    height: '100%',
    className: 'rounded-lg'
  }
};

export function LivePreview({ demoUrl, status, platform }: LivePreviewProps) {
  const frame = PLATFORM_FRAMES[platform];
  const FrameIcon = frame.icon;

  if (status === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
        <div className="p-4 rounded-full bg-muted">
          <FrameIcon className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Ready to Generate</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            Enter your app idea and watch it come to life in real-time
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          {frame.name}
        </Badge>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
        <div className="p-4 rounded-full bg-red-100 dark:bg-red-950">
          <FrameIcon className="h-8 w-8 text-red-600" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-red-600">Generation Failed</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            Something went wrong. Please try again with a different prompt.
          </p>
        </div>
        <Badge variant="destructive" className="text-xs">
          Error
        </Badge>
      </div>
    );
  }

  if (status === 'generating') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
        <div className="relative">
          <div className="p-4 rounded-full bg-blue-100 dark:bg-blue-950">
            <FrameIcon className="h-8 w-8 text-blue-600" />
          </div>
          <div className="absolute -inset-2 rounded-full border-2 border-blue-500 border-t-transparent animate-spin"></div>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Generating Your App</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            AI is crafting your application. This usually takes 30-60 seconds.
          </p>
        </div>
        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse mr-2"></div>
          Generating...
        </Badge>
      </div>
    );
  }

  if (status === 'completed' && demoUrl) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FrameIcon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{frame.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-green-600 border-green-600 text-xs">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
              Live
            </Badge>
            <button
              onClick={() => window.open(demoUrl, '_blank')}
              className="text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Open in new tab
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div 
            className={frame.className}
            style={{ 
              width: frame.width, 
              height: frame.height,
              maxWidth: '100%',
              maxHeight: '100%'
            }}
          >
            <iframe
              src={demoUrl}
              className="w-full h-full border-0"
              title={`${platform} Preview`}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
}
