'use client';

import { useState, useEffect } from 'react';
import { GenerationForm } from './generation-form';
import { LivePreview } from './live-preview';
import { PlatformSelector } from './platform-selector';
import { GenerationProgress } from './generation-progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Zap, Rocket, Smartphone } from 'lucide-react';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';

type GenerationState = {
  status: 'idle' | 'generating' | 'completed' | 'failed';
  chatId?: string;
  appId?: string;
  demoUrl?: string;
  error?: string;
};

const PLATFORM_INFO = {
  'base-app': {
    name: 'Base App',
    description: 'Full-featured Web3 application on Base',
    icon: Zap,
    color: 'bg-blue-500',
    features: ['OnchainKit Integration', 'Wallet Connect', 'DeFi Ready', 'Mobile Responsive']
  },
  'farcaster': {
    name: 'Farcaster Frame',
    description: 'Interactive frames for Farcaster social',
    icon: Sparkles,
    color: 'bg-purple-500',
    features: ['Frame Actions', 'Social Integration', 'Viral Ready', 'Meta Optimized']
  },
  'telegram': {
    name: 'Telegram Mini App',
    description: 'Mini app for Telegram ecosystem',
    icon: Smartphone,
    color: 'bg-blue-400',
    features: ['Mini App SDK', 'Telegram Auth', 'Payment Ready', 'Instant Access']
  },
  'pwa': {
    name: 'Progressive Web App',
    description: 'Installable app for all devices',
    icon: Rocket,
    color: 'bg-green-500',
    features: ['Offline Ready', 'Install Prompt', 'Push Notifications', 'TV Compatible']
  }
};

export function CreateAppInterface() {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('base-app');
  const [generationState, setGenerationState] = useState<GenerationState>({ status: 'idle' });
  const [, setActiveTab] = useState('form');

  // Poll for generation status when generating
  useEffect(() => {
    if (generationState.status === 'generating' && generationState.chatId) {
      const pollInterval = setInterval(async () => {
        try {
          const response = await fetch(`/api/creator/v0/chat/${generationState.chatId}/status`);
          const data = await response.json();
          
          if (data.status === 'completed' && data.demoUrl) {
            setGenerationState(prev => ({
              ...prev,
              status: 'completed',
              demoUrl: data.demoUrl
            }));
            setActiveTab('preview');
            clearInterval(pollInterval);
          } else if (data.status === 'failed') {
            setGenerationState(prev => ({
              ...prev,
              status: 'failed',
              error: 'Generation failed. Please try again.'
            }));
            clearInterval(pollInterval);
          }
        } catch (error) {
          console.error('Failed to poll generation status:', error);
        }
      }, 3000);

      return () => clearInterval(pollInterval);
    }
  }, [generationState.chatId, generationState.status]);

  const handleGenerate = async (prompt: string) => {
    setGenerationState({ status: 'generating' });
    setActiveTab('progress');
    
    try {
      const response = await fetch('/api/creator/v0/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          platform: selectedPlatform
        })
      });

      if (!response.ok) {
        throw new Error('Failed to start generation');
      }

      const data = await response.json();
      setGenerationState({
        status: 'generating',
        chatId: data.chatId,
        appId: data.appId
      });
    } catch (error) {
      setGenerationState({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Failed to generate app'
      });
    }
  };

  const platformInfo = PLATFORM_INFO[selectedPlatform];
  const PlatformIcon = platformInfo.icon;

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-2 rounded-lg ${platformInfo.color} text-white`}>
            <PlatformIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Create {platformInfo.name}</h1>
            <p className="text-muted-foreground">{platformInfo.description}</p>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {platformInfo.features.map((feature) => (
            <Badge key={feature} variant="secondary" className="text-xs">
              {feature}
            </Badge>
          ))}
        </div>
      </div>

      {/* Platform Selector */}
      <div className="mb-8">
        <PlatformSelector
          selected={selectedPlatform}
          onSelect={setSelectedPlatform}
          disabled={generationState.status === 'generating'}
        />
      </div>

      {/* Main Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Panel - Form and Controls */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-500" />
                AI Generation
              </CardTitle>
              <CardDescription>
                Describe your app idea and watch it come to life
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GenerationForm
                onGenerate={handleGenerate}
                disabled={generationState.status === 'generating'}
                platform={selectedPlatform}
              />
            </CardContent>
          </Card>

          {/* Generation Status */}
          {generationState.status !== 'idle' && (
            <Card>
              <CardContent className="pt-6">
                <GenerationProgress
                  platforms={[selectedPlatform]}
                  status={generationState.status}
                  error={generationState.error}
                  chatId={generationState.chatId}
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Panel - Preview */}
        <div className="space-y-6">
          <Card className="h-[600px]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Live Preview</CardTitle>
                {generationState.demoUrl && (
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    Ready
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="h-[calc(100%-80px)]">
              <LivePreview
                demoUrl={generationState.demoUrl}
                status={generationState.status}
                platform={selectedPlatform}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Actions */}
      {generationState.status === 'completed' && generationState.appId && (
        <div className="mt-8 p-6 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-1">
                🎉 App Generated Successfully!
              </h3>
              <p className="text-green-600 dark:text-green-400">
                Your {platformInfo.name} is ready. Deploy it or continue editing.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => window.open(generationState.demoUrl, '_blank')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Open Preview
              </button>
              <button
                onClick={() => {
                  // TODO: Navigate to deployment page
                  console.log('Deploy app:', generationState.appId);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Deploy App
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
