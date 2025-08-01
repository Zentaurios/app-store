'use client';

import { useState, useEffect } from 'react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  CheckCircle, 
  Clock, 
  Zap, 
  X, 
  Eye,
  Code,
  Sparkles,
  Monitor
} from 'lucide-react';
import type { Platform, GenerationStatus } from '../_types/create-app-types';

interface GenerationStep {
  id: string;
  title: string;
  description: string;
  estimatedDuration: number; // in seconds
  status: 'pending' | 'active' | 'completed' | 'error';
  icon: React.ComponentType<{ className?: string }>;
}

interface GenerationProgressProps {
  chatId?: string;
  platforms: Platform[];
  status: GenerationStatus;
  error?: string;
  onCancel?: () => void;
  onComplete?: (result: unknown) => void;
  estimatedTime?: number;
  className?: string;
}

// Generation steps for different platforms
const GENERATION_STEPS: Record<Platform, GenerationStep[]> = {
  'base-app': [
    {
      id: 'init',
      title: 'Initializing',
      description: 'Setting up your Web3 app environment',
      estimatedDuration: 15,
      status: 'pending',
      icon: Sparkles
    },
    {
      id: 'generate',
      title: 'Generating Code',
      description: 'Creating React components and smart contract integration',
      estimatedDuration: 90,
      status: 'pending',
      icon: Code
    },
    {
      id: 'optimize',
      title: 'Optimizing',
      description: 'Applying Base-specific optimizations and OnchainKit integration',
      estimatedDuration: 30,
      status: 'pending',
      icon: Zap
    },
    {
      id: 'preview',
      title: 'Building Preview',
      description: 'Preparing live demo and preview functionality',
      estimatedDuration: 45,
      status: 'pending',
      icon: Eye
    }
  ],
  'farcaster': [
    {
      id: 'init',
      title: 'Initializing Frame',
      description: 'Setting up Farcaster Frame structure',
      estimatedDuration: 10,
      status: 'pending',
      icon: Sparkles
    },
    {
      id: 'generate',
      title: 'Creating Frame',
      description: 'Building frame components and metadata',
      estimatedDuration: 60,
      status: 'pending',
      icon: Code
    },
    {
      id: 'optimize',
      title: 'Frame Optimization',
      description: 'Optimizing for Farcaster specifications',
      estimatedDuration: 20,
      status: 'pending',
      icon: Zap
    },
    {
      id: 'preview',
      title: 'Frame Preview',
      description: 'Generating frame preview and metadata',
      estimatedDuration: 30,
      status: 'pending',
      icon: Eye
    }
  ],
  'telegram': [
    {
      id: 'init',
      title: 'Initializing Mini App',
      description: 'Setting up Telegram Mini App environment',
      estimatedDuration: 10,
      status: 'pending',
      icon: Sparkles
    },
    {
      id: 'generate',
      title: 'Creating Mini App',
      description: 'Building Telegram-optimized components',
      estimatedDuration: 70,
      status: 'pending',
      icon: Code
    },
    {
      id: 'optimize',
      title: 'Telegram Integration',
      description: 'Adding Telegram WebApp SDK and optimizations',
      estimatedDuration: 25,
      status: 'pending',
      icon: Zap
    },
    {
      id: 'preview',
      title: 'Mini App Preview',
      description: 'Preparing Telegram-compatible preview',
      estimatedDuration: 35,
      status: 'pending',
      icon: Eye
    }
  ],
  'pwa': [
    {
      id: 'init',
      title: 'Initializing PWA',
      description: 'Setting up Progressive Web App structure',
      estimatedDuration: 15,
      status: 'pending',
      icon: Sparkles
    },
    {
      id: 'generate',
      title: 'Creating PWA',
      description: 'Building PWA components and service worker',
      estimatedDuration: 100,
      status: 'pending',
      icon: Code
    },
    {
      id: 'optimize',
      title: 'PWA Optimization',
      description: 'Implementing offline support and caching',
      estimatedDuration: 40,
      status: 'pending',
      icon: Zap
    },
    {
      id: 'preview',
      title: 'PWA Preview',
      description: 'Testing installability and offline features',
      estimatedDuration: 50,
      status: 'pending',
      icon: Eye
    }
  ]
};

// Combine steps for multiple platforms
function getCombinedSteps(platforms: Platform[]): GenerationStep[] {
  if (platforms.length === 1) {
    return GENERATION_STEPS[platforms[0]] || [];
  }

  // For multiple platforms, create a combined flow
  return [
    {
      id: 'init',
      title: 'Initializing Multi-Platform Build',
      description: `Setting up environment for ${platforms.length} platforms`,
      estimatedDuration: 20,
      status: 'pending',
      icon: Sparkles
    },
    {
      id: 'generate',
      title: 'Generating Core Application',
      description: 'Creating shared components and platform-specific adaptations',
      estimatedDuration: 120 + (platforms.length - 1) * 30,
      status: 'pending',
      icon: Code
    },
    {
      id: 'optimize',
      title: 'Platform Optimization',
      description: `Optimizing for ${platforms.join(', ')}`,
      estimatedDuration: 45 + (platforms.length - 1) * 15,
      status: 'pending',
      icon: Zap
    },
    {
      id: 'preview',
      title: 'Multi-Platform Preview',
      description: 'Building previews for all selected platforms',
      estimatedDuration: 60 + (platforms.length - 1) * 20,
      status: 'pending',
      icon: Monitor
    }
  ];
}

// Calculate overall progress
function calculateProgress(steps: GenerationStep[]): number {
  const completedSteps = steps.filter(step => step.status === 'completed').length;
  const activeStep = steps.find(step => step.status === 'active');
  
  let progress = (completedSteps / steps.length) * 100;
  
  // Add partial progress for active step
  if (activeStep) {
    progress += (1 / steps.length) * 100 * 0.5; // Assume active step is 50% done
  }
  
  return Math.min(progress, 100);
}

// Estimate time remaining
function calculateTimeRemaining(steps: GenerationStep[]): number {
  const remainingSteps = steps.filter(step => 
    step.status === 'pending' || step.status === 'active'
  );
  
  return remainingSteps.reduce((total, step) => {
    if (step.status === 'active') {
      return total + (step.estimatedDuration * 0.5); // Assume half done
    }
    return total + step.estimatedDuration;
  }, 0);
}

// Format time duration
function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.ceil(seconds)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (remainingSeconds === 0) {
    return `${minutes}m`;
  }
  return `${minutes}m ${Math.ceil(remainingSeconds)}s`;
}

export function GenerationProgress({
  // chatId, // unused but available for future use
  platforms,
  status,
  error,
  onCancel,
  onComplete,
  // estimatedTime, // unused but available for future use
  className = ''
}: GenerationProgressProps) {
  const [steps, setSteps] = useState<GenerationStep[]>(() => getCombinedSteps(platforms));
  const [startTime] = useState<number>(Date.now());
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  // const [currentStepIndex, setCurrentStepIndex] = useState<number>(0); // unused but available for future use

  // Update elapsed time
  useEffect(() => {
    if (status !== 'generating') return;

    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTime);
    }, 1000);

    return () => clearInterval(interval);
  }, [status, startTime]);

  // Simulate step progression (in real implementation, this would come from API)
  useEffect(() => {
    if (status !== 'generating') return;

    const totalDuration = steps.reduce((sum, step) => sum + step.estimatedDuration, 0) * 1000;
    const stepInterval = totalDuration / steps.length;

    const interval = setInterval(() => {
      setSteps(prevSteps => {
        const newSteps = [...prevSteps];
        const activeIndex = newSteps.findIndex(step => step.status === 'active');
        const nextPendingIndex = newSteps.findIndex(step => step.status === 'pending');

        // Complete current active step and start next
        if (activeIndex >= 0 && elapsedTime > (activeIndex + 1) * stepInterval) {
          newSteps[activeIndex].status = 'completed';
          if (nextPendingIndex >= 0) {
            newSteps[nextPendingIndex].status = 'active';
            // setCurrentStepIndex(nextPendingIndex); // commented out with the variable
          }
        }
        // Start first step
        else if (activeIndex === -1 && nextPendingIndex === 0) {
          newSteps[0].status = 'active';
          // setCurrentStepIndex(0); // commented out with the variable
        }

        return newSteps;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [status, elapsedTime, steps]);

  // Handle status changes
  useEffect(() => {
    if (status === 'completed') {
      setSteps(prevSteps => 
        prevSteps.map(step => ({ ...step, status: 'completed' as const }))
      );
      onComplete?.({}); // In real implementation, pass actual result
    } else if (status === 'failed') {
      setSteps(prevSteps => {
        const newSteps = [...prevSteps];
        const activeIndex = newSteps.findIndex(step => step.status === 'active');
        if (activeIndex >= 0) {
          newSteps[activeIndex].status = 'error';
        }
        return newSteps;
      });
    }
  }, [status, onComplete]);

  const progress = calculateProgress(steps);
  const timeRemaining = calculateTimeRemaining(steps);
  const totalEstimatedTime = steps.reduce((sum, step) => sum + step.estimatedDuration, 0);

  if (status === 'idle') {
    return null;
  }

  return (
    <Card className={`${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              {status === 'generating' && (
                <Loader2 className="h-5 w-5 animate-spin text-base-500" />
              )}
              {status === 'completed' && (
                <CheckCircle className="h-5 w-5 text-green-500" />
              )}
              {status === 'failed' && (
                <X className="h-5 w-5 text-red-500" />
              )}
              {status === 'generating' ? 'Generating Your App' : 
               status === 'completed' ? 'Generation Complete!' :
               'Generation Failed'}
            </CardTitle>
            <div className="flex items-center gap-2 mt-1">
              {platforms.map(platform => (
                <Badge key={platform} variant="outline" className="text-xs">
                  {platform.replace('-', ' ')}
                </Badge>
              ))}
            </div>
          </div>
          
          {status === 'generating' && onCancel && (
            <Button
              onClick={onCancel}
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-red-500"
            >
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Overall progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-300">
              Progress: {Math.round(progress)}%
            </span>
            {status === 'generating' && (
              <span className="text-gray-500 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {timeRemaining > 0 ? formatDuration(timeRemaining) : 'Almost done'}
              </span>
            )}
          </div>
          <Progress 
            value={progress} 
            className="h-2" 
          />
        </div>

        {/* Step details */}
        <div className="space-y-3">
          {steps.map((step) => {
            const StepIcon = step.icon;
            
            return (
              <div key={step.id} className="flex items-center gap-3">
                <div className={`
                  flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                  ${step.status === 'completed' ? 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400' :
                    step.status === 'active' ? 'bg-base-100 dark:bg-base-900 text-base-600 dark:text-base-400' :
                    step.status === 'error' ? 'bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400' :
                    'bg-gray-100 dark:bg-gray-800 text-gray-400'}
                `}>
                  {step.status === 'completed' ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : step.status === 'active' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : step.status === 'error' ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <StepIcon className="h-4 w-4" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className={`
                    font-medium text-sm
                    ${step.status === 'completed' ? 'text-green-600 dark:text-green-400' :
                      step.status === 'active' ? 'text-base-600 dark:text-base-400' :
                      step.status === 'error' ? 'text-red-600 dark:text-red-400' :
                      'text-gray-500 dark:text-gray-400'}
                  `}>
                    {step.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {step.description}
                  </div>
                </div>
                
                {step.status === 'active' && (
                  <div className="text-xs text-gray-500">
                    ~{formatDuration(step.estimatedDuration)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Error message display */}
        {status === 'failed' && error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <X className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm font-medium">Generation Failed</span>
            </div>
            <p className="text-red-600 dark:text-red-400 text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Summary stats */}
        {(status === 'completed' || status === 'failed') && (
          <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>Total time: {formatDuration(elapsedTime / 1000)}</span>
              <span>Estimated: {formatDuration(totalEstimatedTime)}</span>
            </div>
          </div>
        )}

        {/* Background generation notice */}
        {status === 'generating' && (
          <div className="text-xs text-gray-500 dark:text-gray-400 p-2 bg-gray-50 dark:bg-gray-800 rounded">
            💡 You can safely navigate away - generation will continue in the background
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default GenerationProgress;
