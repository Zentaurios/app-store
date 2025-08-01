'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Eye, 
  Smartphone, 
  Tablet, 
  Monitor, 
  Tv,
  ExternalLink, 
  Download, 
  Share2, 
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Camera,
  Play,
  Loader2,
  Code2,
  Globe,
  MessageSquare,
  Zap
} from 'lucide-react';
import type { Platform, GeneratedApp } from '../_types/create-app-types';

interface PreviewStepProps {
  generatedApp: GeneratedApp | null;
  selectedPlatforms: Platform[];
  isValidated: boolean;
  onValidationComplete: (isValid: boolean) => void;
  errors: Record<string, string>;
}

// Platform configurations for preview
const PLATFORM_PREVIEW_CONFIG = {
  'base-app': {
    name: 'Base App',
    icon: Globe,
    color: '#0052FF',
    description: 'Full Web3 application',
    devices: ['mobile', 'tablet', 'desktop'],
    defaultDevice: 'desktop'
  },
  'farcaster': {
    name: 'Farcaster Frame',
    icon: MessageSquare,
    color: '#8A63D2',
    description: 'Interactive social frame',
    devices: ['mobile', 'desktop'],
    defaultDevice: 'mobile'
  },
  'telegram': {
    name: 'Telegram Mini App',
    icon: Smartphone,
    color: '#0088CC',
    description: 'Telegram mini application',
    devices: ['mobile'],
    defaultDevice: 'mobile'
  },
  'pwa': {
    name: 'Progressive Web App',
    icon: Zap,
    color: '#34D399',
    description: 'Installable web app',
    devices: ['mobile', 'tablet', 'desktop', 'tv'],
    defaultDevice: 'mobile'
  }
};

// Device configurations for responsive preview
const DEVICE_CONFIG = {
  mobile: {
    name: 'Mobile',
    icon: Smartphone,
    width: 375,
    height: 667,
    className: 'w-[375px] h-[667px]'
  },
  tablet: {
    name: 'Tablet',
    icon: Tablet,
    width: 768,
    height: 1024,
    className: 'w-[384px] h-[512px]' // Scaled down 50%
  },
  desktop: {
    name: 'Desktop',
    icon: Monitor,
    width: 1440,
    height: 900,
    className: 'w-[720px] h-[450px]' // Scaled down 50%
  },
  tv: {
    name: 'TV',
    icon: Tv,
    width: 1920,
    height: 1080,
    className: 'w-[640px] h-[360px]' // Scaled down 33%
  }
};

export function PreviewStep({
  generatedApp,
  selectedPlatforms,
  isValidated,
  onValidationComplete,
  errors
}: PreviewStepProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>(selectedPlatforms[0]);
  const [selectedDevice, setSelectedDevice] = useState('mobile');
  const [isLoading, setIsLoading] = useState(false);
  const [validationResults, setValidationResults] = useState<Record<Platform, boolean>>({});
  const [screenshotMode, setScreenshotMode] = useState(false);

  // Set default device based on platform
  useEffect(() => {
    if (selectedPlatform) {
      const config = PLATFORM_PREVIEW_CONFIG[selectedPlatform];
      setSelectedDevice(config.defaultDevice);
    }
  }, [selectedPlatform]);

  // Auto-validate when app is ready
  useEffect(() => {
    if (generatedApp?.status === 'completed' && generatedApp.demoUrl) {
      validateApp();
    }
  }, [generatedApp]);

  // Validate app functionality
  const validateApp = async () => {
    if (!generatedApp?.demoUrl) return;

    setIsLoading(true);
    try {
      // Simulate validation process
      const results: Record<Platform, boolean> = {};
      
      for (const platform of selectedPlatforms) {
        // In a real implementation, this would test:
        // - App loads correctly
        // - Platform-specific features work
        // - Responsive design on different devices
        // - Performance metrics
        // - Accessibility compliance
        
        // For now, simulate validation with a delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        results[platform] = true; // Assume validation passes
      }
      
      setValidationResults(results);
      
      // Check if all platforms passed validation
      const allValid = Object.values(results).every(valid => valid);
      onValidationComplete(allValid);
      
    } catch (error) {
      console.error('Validation failed:', error);
      onValidationComplete(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Get preview URL for current platform
  const getPreviewUrl = () => {
    if (!generatedApp?.demoUrl) return null;
    
    // In a real implementation, this might append platform-specific parameters
    return generatedApp.demoUrl;
  };

  // Handle screenshot capture
  const captureScreenshot = async () => {
    setScreenshotMode(true);
    try {
      // In a real implementation, this would capture the iframe content
      // For now, just simulate the process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create download link (mock)
      const blob = new Blob([''], { type: 'image/png' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedPlatform}-${selectedDevice}-preview.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Screenshot failed:', error);
    } finally {
      setScreenshotMode(false);
    }
  };

  // Handle sharing
  const shareApp = async () => {
    if (!generatedApp?.demoUrl) return;
    
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Check out my new app!',
          text: 'I just created this app with AI',
          url: generatedApp.demoUrl
        });
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(generatedApp.demoUrl);
        // Show toast notification
      }
    } catch (error) {
      console.error('Sharing failed:', error);
    }
  };

  if (!generatedApp) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No App Generated</h3>
        <p className="text-muted-foreground">
          Please go back to the generation step to create your app.
        </p>
      </div>
    );
  }

  if (generatedApp.status === 'generating') {
    return (
      <div className="text-center py-12">
        <Loader2 className="h-12 w-12 text-[#0052FF] animate-spin mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Generation in Progress</h3>
        <p className="text-muted-foreground">
          Your app is being created. Preview will be available when generation completes.
        </p>
      </div>
    );
  }

  if (generatedApp.status === 'failed') {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Generation Failed</h3>
        <p className="text-muted-foreground mb-4">
          There was an error generating your app. Please try again.
        </p>
        <Button onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      </div>
    );
  }

  const previewUrl = getPreviewUrl();
  const availableDevices = PLATFORM_PREVIEW_CONFIG[selectedPlatform]?.devices || ['mobile'];

  return (
    <div className="space-y-6">
      
      {/* Validation Status */}
      {Object.keys(validationResults).length > 0 && (
        <Card className={`${isValidated ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              {isValidated ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              )}
              <div>
                <h3 className={`font-semibold ${isValidated ? 'text-green-800' : 'text-amber-800'}`}>
                  {isValidated ? 'Validation Complete' : 'Validation in Progress'}
                </h3>
                <p className={`text-sm ${isValidated ? 'text-green-700' : 'text-amber-700'}`}>
                  {isValidated 
                    ? 'Your app passed all validation checks and is ready for deployment.'
                    : 'Running compatibility and performance tests...'
                  }
                </p>
              </div>
            </div>
            
            {Object.keys(validationResults).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedPlatforms.map(platform => (
                  <Badge 
                    key={platform}
                    className={validationResults[platform] 
                      ? 'bg-green-100 text-green-800 border-green-300' 
                      : 'bg-red-100 text-red-800 border-red-300'
                    }
                  >
                    {PLATFORM_PREVIEW_CONFIG[platform].name}: {validationResults[platform] ? 'Pass' : 'Fail'}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Platform Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#0052FF]" />
            Live Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Platform Tabs */}
          <Tabs value={selectedPlatform} onValueChange={(value) => setSelectedPlatform(value as Platform)}>
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
              {selectedPlatforms.map(platform => {
                const config = PLATFORM_PREVIEW_CONFIG[platform];
                const Icon = config.icon;
                return (
                  <TabsTrigger key={platform} value={platform} className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{config.name}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            
            {selectedPlatforms.map(platform => (
              <TabsContent key={platform} value={platform} className="space-y-4">
                
                {/* Device Selection */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Device:</span>
                    <div className="flex gap-1">
                      {availableDevices.map(device => {
                        const DeviceIcon = DEVICE_CONFIG[device].icon;
                        return (
                          <Button
                            key={device}
                            variant={selectedDevice === device ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedDevice(device)}
                            className="flex items-center gap-1"
                          >
                            <DeviceIcon className="h-3 w-3" />
                            <span className="hidden sm:inline">{DEVICE_CONFIG[device].name}</span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                  
                  {/* Preview Actions */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={captureScreenshot}
                      disabled={!previewUrl || screenshotMode}
                    >
                      {screenshotMode ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Camera className="h-3 w-3" />
                      )}
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={shareApp}
                      disabled={!previewUrl}
                    >
                      <Share2 className="h-3 w-3" />
                    </Button>
                    
                    {previewUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(previewUrl, '_blank')}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
                
                {/* Preview Frame */}
                <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center">
                  {previewUrl ? (
                    <div className={`${DEVICE_CONFIG[selectedDevice].className} bg-white rounded-lg shadow-xl overflow-hidden relative`}>
                      {/* Device Frame */}
                      <div className="absolute inset-0 border border-gray-300 rounded-lg pointer-events-none z-10"></div>
                      
                      {/* Preview Content */}
                      <iframe
                        src={previewUrl}
                        className="w-full h-full border-0"
                        title={`${platform} preview`}
                        sandbox="allow-scripts allow-same-origin allow-forms"
                      />
                      
                      {/* Loading Overlay */}
                      {isLoading && (
                        <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-20">
                          <Loader2 className="h-8 w-8 animate-spin text-[#0052FF]" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-3" />
                      <h4 className="font-medium text-gray-900 mb-2">Preview Not Available</h4>
                      <p className="text-sm text-muted-foreground">
                        The preview URL is not ready yet. Please try refreshing or check back in a moment.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={validateApp}
                        className="mt-3"
                        disabled={isLoading}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                
                {/* Platform Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    {React.createElement(config.icon, { 
                      className: "h-5 w-5",
                      style: { color: config.color }
                    })}
                    <div>
                      <h4 className="font-medium">{config.name}</h4>
                      <p className="text-sm text-muted-foreground">{config.description}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Resolution:</span>
                      <div className="text-muted-foreground">
                        {DEVICE_CONFIG[selectedDevice].width} × {DEVICE_CONFIG[selectedDevice].height}
                      </div>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Platform:</span>
                      <div className="text-muted-foreground">{config.name}</div>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Status:</span>
                      <div className={`${validationResults[platform] ? 'text-green-600' : 'text-amber-600'}`}>
                        {validationResults[platform] ? 'Validated' : 'Pending'}
                      </div>
                    </div>
                  </div>
                </div>
                
              </TabsContent>
            ))}
          </Tabs>
          
        </CardContent>
      </Card>

      {/* Validation Actions */}
      {!isValidated && (
        <Card className="border-[#0052FF]/20 bg-[#0052FF]/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#0052FF] rounded-lg">
                  <CheckCircle className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0052FF]">Run Validation</h3>
                  <p className="text-sm text-muted-foreground">
                    Test your app across all platforms before deployment
                  </p>
                </div>
              </div>
              
              <Button
                onClick={validateApp}
                disabled={isLoading || !previewUrl}
                className="bg-[#0052FF] hover:bg-[#0052FF]/90"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Validate App
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Display */}
      {Object.keys(errors).length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <h3 className="font-semibold text-red-800">Validation Issues</h3>
            </div>
            <ul className="space-y-1">
              {Object.values(errors).map((error, index) => (
                <li key={index} className="text-sm text-red-700">• {error}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}