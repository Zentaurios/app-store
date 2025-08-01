'use client'

import { useState } from 'react'
import { App } from '@/types'
import { Button } from '@/components/ui/button'
import { 
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Loader2,
  Smartphone,
  Tablet,
  Monitor,
  Tv
} from 'lucide-react'

interface AppPreviewProps {
  app: App
}

type ViewportSize = 'mobile' | 'tablet' | 'desktop' | 'tv'

const VIEWPORT_DIMENSIONS = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1200, height: 800 },
  tv: { width: 1920, height: 1080 }
} as const

export function AppPreview({ app }: AppPreviewProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [iframeError, setIframeError] = useState(false)
  const [viewportSize, setViewportSize] = useState<ViewportSize>('desktop')

  const handleRefresh = () => {
    setIsRefreshing(true)
    setIframeError(false)
    
    // Simulate refresh delay
    setTimeout(() => {
      setIsRefreshing(false)
    }, 1000)
  }

  const handleIframeError = () => {
    setIframeError(true)
  }

  if (!app.demo_url) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/20 rounded-lg">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-medium">No Preview Available</h3>
            <p className="text-sm text-muted-foreground">
              This app hasn&#39;t been generated yet or doesn&#39;t have a demo URL.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (iframeError) {
    return (
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex flex-col space-y-3 p-4 border-b border-muted">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">App Preview</h3>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </Button>
              <Button asChild size="sm">
                <a 
                  href={app.demo_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in New Tab
                </a>
              </Button>
            </div>
          </div>
          
          {/* Viewport Size Controls */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground mr-2">View as:</span>
            <div className="flex gap-1">
              <Button
                variant={viewportSize === 'mobile' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewportSize('mobile')}
                className="px-2"
              >
                <Smartphone className="w-4 h-4" />
              </Button>
              <Button
                variant={viewportSize === 'tablet' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewportSize('tablet')}
                className="px-2"
              >
                <Tablet className="w-4 h-4" />
              </Button>
              <Button
                variant={viewportSize === 'desktop' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewportSize('desktop')}
                className="px-2"
              >
                <Monitor className="w-4 h-4" />
              </Button>
              <Button
                variant={viewportSize === 'tv' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewportSize('tv')}
                className="px-2"
              >
                <Tv className="w-4 h-4" />
              </Button>
            </div>
            <span className="text-xs text-muted-foreground ml-2">
              {VIEWPORT_DIMENSIONS[viewportSize].width} × {VIEWPORT_DIMENSIONS[viewportSize].height}
            </span>
          </div>
        </div>

        {/* Error State */}
        <div className="flex-1 flex items-center justify-center bg-muted/20">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="font-medium">Preview Error</h3>
              <p className="text-sm text-muted-foreground">
                Unable to load the app preview. Try opening in a new tab.
              </p>
            </div>
            <Button 
              variant="outline" 
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col space-y-3 p-4 border-b">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">App Preview</h3>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
            <Button asChild size="sm">
              <a 
                href={app.demo_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1"
              >
                <ExternalLink className="w-4 h-4" />
                Open in New Tab
              </a>
            </Button>
          </div>
        </div>
        
        {/* Viewport Size Controls */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground mr-2">View as:</span>
          <div className="flex gap-1">
            <Button
              variant={viewportSize === 'mobile' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewportSize('mobile')}
              className="px-2"
            >
              <Smartphone className="w-4 h-4" />
            </Button>
            <Button
              variant={viewportSize === 'tablet' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewportSize('tablet')}
              className="px-2"
            >
              <Tablet className="w-4 h-4" />
            </Button>
            <Button
              variant={viewportSize === 'desktop' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewportSize('desktop')}
              className="px-2"
            >
              <Monitor className="w-4 h-4" />
            </Button>
            <Button
              variant={viewportSize === 'tv' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewportSize('tv')}
              className="px-2"
            >
              <Tv className="w-4 h-4" />
            </Button>
          </div>
          <span className="text-xs text-muted-foreground ml-2">
            {VIEWPORT_DIMENSIONS[viewportSize].width} × {VIEWPORT_DIMENSIONS[viewportSize].height}
          </span>
        </div>
      </div>

      {/* Preview */}
      <div className="flex-1 relative bg-gray-100 dark:bg-gray-900 flex items-center justify-center overflow-auto min-h-96">
        {isRefreshing && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        )}
        <div 
          className="bg-white dark:bg-gray-800 shadow-lg transition-all duration-300 ease-in-out"
          style={{
            width: `min(${VIEWPORT_DIMENSIONS[viewportSize].width}px, 100%)`,
            height: `min(${VIEWPORT_DIMENSIONS[viewportSize].height}px, calc(100% - 2rem))`,
            maxWidth: '100%',
            maxHeight: 'calc(100% - 2rem)'
          }}
        >
          <iframe
            key={`${viewportSize}-${app.demo_url}`}
            src={app.demo_url}
            className="w-full h-full border-0 rounded-lg"
            title={`Preview of ${app.generation_prompt || 'app'} - ${viewportSize} view`}
            onError={handleIframeError}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          />
        </div>
      </div>
    </div>
  )
}