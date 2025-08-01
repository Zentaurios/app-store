'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';

type GenerationStatus = 'idle' | 'pending' | 'generating' | 'validating' | 'completed' | 'failed' | 'cancelled';

interface GenerationProgress {
  status: GenerationStatus;
  progress: number; // 0-100
  stage: string;
  message: string;
  timestamp: number;
  estimatedTimeRemaining?: number;
}

interface GenerationResult {
  chatId: string;
  appId: string;
  demoUrl?: string;
  previewUrl?: string;
  status: GenerationStatus;
  files?: { path: string; content: string }[];
  error?: string;
  validationResults?: any[];
  logs?: string[];
}

interface GenerationPollingOptions {
  enableWebSocket?: boolean;
  pollingInterval?: number;
  maxRetries?: number;
  onProgress?: (progress: GenerationProgress) => void;
  onComplete?: (result: GenerationResult) => void;
  onError?: (error: string) => void;
  onStatusChange?: (status: GenerationStatus) => void;
}

export function useGenerationPolling(options: GenerationPollingOptions = {}) {
  const {
    enableWebSocket = true,
    pollingInterval = 2000,
    maxRetries = 30,
    onProgress,
    onComplete,
    onError,
    onStatusChange
  } = options;

  const [chatId, setChatId] = useState<string | null>(null);
  const [appId, setAppId] = useState<string | null>(null);
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Update status and notify listeners
  const updateStatus = useCallback((newStatus: GenerationStatus) => {
    setStatus(newStatus);
    onStatusChange?.(newStatus);
  }, [onStatusChange]);

  // Update progress and notify listeners
  const updateProgress = useCallback((newProgress: GenerationProgress) => {
    setProgress(newProgress);
    updateStatus(newProgress.status);
    onProgress?.(newProgress);
  }, [onProgress, updateStatus]);

  // WebSocket connection management
  const connectWebSocket = useCallback((chatId: string) => {
    if (!enableWebSocket || typeof window === 'undefined') return false;

    try {
      // Close existing connection
      if (wsRef.current) {
        wsRef.current.close();
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/creator/v0/chat/${chatId}/progress`;
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected for chat:', chatId);
        setIsConnected(true);
        setRetryCount(0);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'progress') {
            updateProgress(data.progress);
          } else if (data.type === 'complete') {
            const result: GenerationResult = {
              chatId,
              appId: data.appId,
              demoUrl: data.demoUrl,
              previewUrl: data.previewUrl,
              status: 'completed',
              files: data.files,
              validationResults: data.validationResults,
              logs: data.logs
            };
            setResult(result);
            updateStatus('completed');
            onComplete?.(result);
            cleanup();
          } else if (data.type === 'error') {
            const errorMessage = data.error || 'Generation failed';
            setError(errorMessage);
            updateStatus('failed');
            onError?.(errorMessage);
            cleanup();
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        setIsConnected(false);
        
        // Auto-reconnect if not intentional close and still generating
        if (event.code !== 1000 && status === 'generating' && retryCount < maxRetries) {
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
            connectWebSocket(chatId);
          }, Math.min(1000 * Math.pow(2, retryCount), 10000)); // Exponential backoff
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };

      return true;
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      return false;
    }
  }, [enableWebSocket, status, retryCount, maxRetries, updateProgress, updateStatus, onComplete, onError]);

  // Polling fallback for progress updates
  const pollProgress = useCallback(async (chatId: string, appId: string) => {
    if (!chatId) return;

    try {
      abortControllerRef.current = new AbortController();
      
      const response = await fetch(`/api/creator/v0/chat/${chatId}/status`, {
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      const progressData: GenerationProgress = {
        status: data.status,
        progress: data.progress || 0,
        stage: data.stage || 'Processing',
        message: data.message || 'Generating your app...',
        timestamp: Date.now(),
        estimatedTimeRemaining: data.estimatedTimeRemaining
      };

      updateProgress(progressData);

      if (data.status === 'completed') {
        const result: GenerationResult = {
          chatId,
          appId,
          demoUrl: data.demoUrl,
          previewUrl: data.previewUrl,
          status: 'completed',
          files: data.files,
          validationResults: data.validationResults,
          logs: data.logs
        };
        setResult(result);
        onComplete?.(result);
        return true; // Stop polling
      } else if (data.status === 'failed') {
        const errorMessage = data.error || 'Generation failed';
        setError(errorMessage);
        updateStatus('failed');
        onError?.(errorMessage);
        return true; // Stop polling
      }

      return false; // Continue polling
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return true; // Stop polling (aborted)
      }
      
      console.error('Polling error:', error);
      
      if (retryCount >= maxRetries) {
        const errorMessage = 'Maximum retry attempts reached';
        setError(errorMessage);
        updateStatus('failed');
        onError?.(errorMessage);
        return true; // Stop polling
      }
      
      setRetryCount(prev => prev + 1);
      return false; // Continue polling with retry
    }
  }, [updateProgress, updateStatus, onComplete, onError, retryCount, maxRetries]);

  // Start polling with interval
  const startPolling = useCallback((chatId: string, appId: string) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }

    pollIntervalRef.current = setInterval(async () => {
      const shouldStop = await pollProgress(chatId, appId);
      if (shouldStop && pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    }, pollingInterval);

    // Initial poll
    pollProgress(chatId, appId);
  }, [pollProgress, pollingInterval]);

  // Cleanup function
  const cleanup = useCallback(() => {
    // Close WebSocket
    if (wsRef.current) {
      wsRef.current.close(1000, 'Cleanup');
      wsRef.current = null;
    }

    // Clear polling interval
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    // Abort any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsConnected(false);
  }, []);

  // Start generation monitoring
  const startMonitoring = useCallback((chatId: string, appId: string) => {
    setChatId(chatId);
    setAppId(appId);
    setError(null);
    setResult(null);
    setRetryCount(0);
    updateStatus('generating');

    // Try WebSocket first, fallback to polling
    const wsConnected = connectWebSocket(chatId);
    
    if (!wsConnected) {
      console.log('WebSocket not available, using polling fallback');
      startPolling(chatId, appId);
    } else {
      // Also start polling as a backup in case WebSocket fails
      setTimeout(() => {
        if (!isConnected && status === 'generating') {
          console.log('WebSocket backup: starting polling');
          startPolling(chatId, appId);
        }
      }, 5000);
    }
  }, [connectWebSocket, startPolling, updateStatus, isConnected, status]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    cleanup();
    updateStatus('cancelled');
    toast('Generation cancelled');
  }, [cleanup, updateStatus]);

  // Retry generation
  const retryGeneration = useCallback(() => {
    if (chatId && appId) {
      setError(null);
      setRetryCount(0);
      startMonitoring(chatId, appId);
    }
  }, [chatId, appId, startMonitoring]);

  // Reset state
  const reset = useCallback(() => {
    cleanup();
    setChatId(null);
    setAppId(null);
    setStatus('idle');
    setProgress(null);
    setResult(null);
    setError(null);
    setRetryCount(0);
  }, [cleanup]);

  // Auto-cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // Monitor connection status for WebSocket reconnection
  useEffect(() => {
    if (!isConnected && chatId && status === 'generating' && enableWebSocket) {
      const timeout = setTimeout(() => {
        if (!isConnected && retryCount < maxRetries) {
          console.log('WebSocket reconnection attempt:', retryCount + 1);
          connectWebSocket(chatId);
        }
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, [isConnected, chatId, status, enableWebSocket, retryCount, maxRetries, connectWebSocket]);

  return {
    // State
    chatId,
    appId,
    status,
    progress,
    result,
    error,
    isConnected,
    retryCount,
    isGenerating: status === 'generating' || status === 'validating',
    isCompleted: status === 'completed',
    isFailed: status === 'failed',
    canRetry: status === 'failed' && retryCount < maxRetries,

    // Actions
    startMonitoring,
    stopMonitoring,
    retryGeneration,
    reset,

    // Progress helpers
    progressPercentage: progress?.progress || 0,
    currentStage: progress?.stage || '',
    currentMessage: progress?.message || '',
    estimatedTimeRemaining: progress?.estimatedTimeRemaining,
    
    // Connection status
    connectionType: isConnected ? 'websocket' : 'polling',
    isReconnecting: !isConnected && status === 'generating' && retryCount > 0
  };
}