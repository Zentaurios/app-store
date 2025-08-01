'use client';

import { useState, useCallback } from 'react';
import { AlertTriangle, RefreshCw, Wifi, Settings, HelpCircle, Bug, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

export type ErrorCategory = 
  | 'network' 
  | 'validation' 
  | 'generation' 
  | 'timeout' 
  | 'rate_limit' 
  | 'server' 
  | 'unknown';

export interface ErrorInfo {
  message: string;
  category: ErrorCategory;
  code?: string;
  retryable: boolean;
  suggestions: string[];
  technicalDetails?: string;
}

interface ErrorRecoveryProps {
  error: string | Error;
  onRetry?: () => void;
  onReset?: () => void;
  onReport?: (errorDetails: ErrorInfo) => void;
  className?: string;
}

// Error categorization and analysis
function analyzeError(error: string | Error): ErrorInfo {
  const errorMessage = error instanceof Error ? error.message : error;
  const errorString = errorMessage.toLowerCase();

  // Network errors
  if (errorString.includes('fetch') || 
      errorString.includes('network') || 
      errorString.includes('connection') ||
      errorString.includes('cors')) {
    return {
      message: 'Network connection issue',
      category: 'network',
      retryable: true,
      suggestions: [
        'Check your internet connection',
        'Try refreshing the page',
        'Disable VPN if enabled',
        'Check if you\'re behind a firewall'
      ],
      technicalDetails: errorMessage
    };
  }

  // Validation errors
  if (errorString.includes('validation') || 
      errorString.includes('invalid') || 
      errorString.includes('required') ||
      errorString.includes('missing')) {
    return {
      message: 'Input validation failed',
      category: 'validation',
      retryable: false,
      suggestions: [
        'Check that all required fields are filled',
        'Ensure your app description is detailed enough',
        'Verify platform compatibility',
        'Review your selected options'
      ],
      technicalDetails: errorMessage
    };
  }

  // Rate limiting
  if (errorString.includes('rate limit') || 
      errorString.includes('too many requests') ||
      errorString.includes('429')) {
    return {
      message: 'Too many requests - please wait',
      category: 'rate_limit',
      retryable: true,
      suggestions: [
        'Wait a few minutes before retrying',
        'Reduce the number of platforms if possible',
        'Try generating simpler apps first',
        'Contact support if this persists'
      ],
      technicalDetails: errorMessage
    };
  }

  // Timeout errors
  if (errorString.includes('timeout') || 
      errorString.includes('timed out') ||
      errorString.includes('time out')) {
    return {
      message: 'Generation took too long',
      category: 'timeout',
      retryable: true,
      suggestions: [
        'Try a simpler app description',
        'Reduce the number of platforms',
        'Check your internet connection',
        'Retry with fewer features initially'
      ],
      technicalDetails: errorMessage
    };
  }

  // Generation-specific errors
  if (errorString.includes('generation') || 
      errorString.includes('v0') ||
      errorString.includes('chat') ||
      errorString.includes('prompt')) {
    return {
      message: 'App generation failed',
      category: 'generation',
      retryable: true,
      suggestions: [
        'Try rephrasing your app description',
        'Be more specific about desired features',
        'Check platform compatibility',
        'Simplify your requirements initially'
      ],
      technicalDetails: errorMessage
    };
  }

  // Server errors
  if (errorString.includes('500') || 
      errorString.includes('503') ||
      errorString.includes('502') ||
      errorString.includes('server')) {
    return {
      message: 'Server temporarily unavailable',
      category: 'server',
      retryable: true,
      suggestions: [
        'The service is temporarily down',
        'Try again in a few minutes',
        'Check our status page',
        'Contact support if this persists'
      ],
      technicalDetails: errorMessage
    };
  }

  // Default unknown error
  return {
    message: 'An unexpected error occurred',
    category: 'unknown',
    retryable: true,
    suggestions: [
      'Try refreshing the page',
      'Clear your browser cache',
      'Try a different browser',
      'Contact support with the details below'
    ],
    technicalDetails: errorMessage
  };
}

// Get icon for error category
function getErrorIcon(category: ErrorCategory) {
  switch (category) {
    case 'network':
      return <Wifi className="h-5 w-5" />;
    case 'validation':
      return <AlertTriangle className="h-5 w-5" />;
    case 'generation':
      return <Settings className="h-5 w-5" />;
    case 'timeout':
      return <Clock className="h-5 w-5" />;
    case 'rate_limit':
      return <Clock className="h-5 w-5" />;
    case 'server':
      return <AlertTriangle className="h-5 w-5" />;
    default:
      return <HelpCircle className="h-5 w-5" />;
  }
}

// Get severity color for error category
function getErrorSeverity(category: ErrorCategory): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (category) {
    case 'validation':
      return 'secondary';
    case 'network':
    case 'timeout':
    case 'rate_limit':
      return 'outline';
    case 'server':
    case 'generation':
      return 'destructive';
    default:
      return 'default';
  }
}

export function ErrorRecovery({ 
  error, 
  onRetry, 
  onReset, 
  onReport, 
  className = '' 
}: ErrorRecoveryProps) {
  const [isReporting, setIsReporting] = useState(false);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  
  const errorInfo = analyzeError(error);

  const handleReport = useCallback(async () => {
    if (!onReport) return;
    
    setIsReporting(true);
    try {
      await onReport(errorInfo);
    } catch (err) {
      console.error('Failed to report error:', err);
    } finally {
      setIsReporting(false);
    }
  }, [errorInfo, onReport]);

  return (
    <Card className={`border-red-200 dark:border-red-800 ${className}`}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="text-red-500">
            {getErrorIcon(errorInfo.category)}
          </div>
          <div className="flex-1">
            <CardTitle className="text-red-900 dark:text-red-100">
              {errorInfo.message}
            </CardTitle>
            {/* Fix: Move badges outside CardDescription to avoid div in p */}
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={getErrorSeverity(errorInfo.category)}>
                {errorInfo.category.replace('_', ' ')}
              </Badge>
              {errorInfo.retryable && (
                <Badge variant="outline" className="text-green-600 dark:text-green-400">
                  Retryable
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Suggestions */}
        <div>
          <h4 className="font-medium mb-2 text-gray-900 dark:text-gray-100">
            What you can try:
          </h4>
          <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-300">
            {errorInfo.suggestions.map((suggestion, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-gray-400 mt-1">•</span>
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 pt-2">
          {errorInfo.retryable && onRetry && (
            <Button 
              onClick={onRetry}
              variant="default"
              size="sm"
              className="bg-[#0052FF] hover:bg-[#0052FF]/90"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          )}
          
          {onReset && (
            <Button 
              onClick={onReset}
              variant="outline"
              size="sm"
            >
              Start Over
            </Button>
          )}

          {onReport && (
            <Button 
              onClick={handleReport}
              variant="ghost"
              size="sm"
              disabled={isReporting}
            >
              <Bug className="h-4 w-4 mr-2" />
              {isReporting ? 'Reporting...' : 'Report Issue'}
            </Button>
          )}
        </div>

        {/* Technical details toggle */}
        {errorInfo.technicalDetails && (
          <div>
            <Button
              onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-0 h-auto"
            >
              {showTechnicalDetails ? 'Hide' : 'Show'} technical details
            </Button>
            
            {showTechnicalDetails && (
              <Alert className="mt-2 bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700">
                <AlertDescription className="text-xs font-mono text-gray-600 dark:text-gray-300 break-all">
                  {errorInfo.technicalDetails}
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Additional help */}
        <div className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-200 dark:border-gray-700">
          If this problem persists, please contact support with the technical details above.
        </div>
      </CardContent>
    </Card>
  );
}

// Hook for automatic error recovery with exponential backoff
export function useErrorRecovery() {
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  const retry = useCallback(async <T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> => {
    if (retryCount >= maxRetries) {
      throw new Error(`Failed after ${maxRetries} retries`);
    }

    setIsRetrying(true);
    
    try {
      // Exponential backoff: 1s, 2s, 4s
      const delay = baseDelay * Math.pow(2, retryCount);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      const result = await operation();
      setRetryCount(0); // Reset on success
      return result;
    } catch (error) {
      setRetryCount(prev => prev + 1);
      throw error;
    } finally {
      setIsRetrying(false);
    }
  }, [retryCount]);

  const reset = useCallback(() => {
    setRetryCount(0);
    setIsRetrying(false);
  }, []);

  return {
    retry,
    reset,
    retryCount,
    isRetrying,
    canRetry: retryCount < 3
  };
}

export default ErrorRecovery;
