'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'platform-specific';
type PreviewStatus = 'idle' | 'loading' | 'ready' | 'error';

interface DeviceConfig {
  width: number;
  height: number;
  dpr: number;
  userAgent?: string;
}

interface PreviewState {
  status: PreviewStatus;
  demoUrl?: string;
  platform: Platform;
  deviceType: DeviceType;
  deviceModel: string;
  isRotated: boolean;
  scale: number;
  isFullscreen: boolean;
  isInteractive: boolean;
}

interface ScreenshotOptions {
  quality?: number;
  format?: 'png' | 'jpeg' | 'webp';
  filename?: string;
}

interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  memoryUsage?: number;
  networkRequests?: number;
}

interface ShareOptions {
  title?: string;
  text?: string;
  url?: string;
}

const DEVICE_CONFIGURATIONS = {
  mobile: {
    'iPhone 15 Pro': { 
      width: 393, 
      height: 852, 
      dpr: 3,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15'
    },
    'Samsung S24': { 
      width: 360, 
      height: 780, 
      dpr: 3,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36'
    },
    'Pixel 8': { 
      width: 412, 
      height: 892, 
      dpr: 2.75,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36'
    }
  },
  tablet: {
    'iPad Pro': { 
      width: 1024, 
      height: 1366, 
      dpr: 2,
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15'
    },
    'Surface Pro': { 
      width: 912, 
      height: 1368, 
      dpr: 2,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101'
    },
    'Tab S9': { 
      width: 800, 
      height: 1280, 
      dpr: 2.5,
      userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-X910) AppleWebKit/537.36'
    }
  },
  desktop: {
    'MacBook Pro': { 
      width: 1512, 
      height: 982, 
      dpr: 2,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
    },
    'Windows Laptop': { 
      width: 1366, 
      height: 768, 
      dpr: 1,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    '4K Monitor': { 
      width: 3840, 
      height: 2160, 
      dpr: 1,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  }
};

const PLATFORM_CONFIGS = {
  'farcaster': { width: 1200, height: 630, dpr: 1 },
  'telegram': { width: 375, height: 600, dpr: 2 }
};

export function useLivePreview(initialPlatform: Platform = 'base-app') {
  const [state, setState] = useState<PreviewState>({
    status: 'idle',
    platform: initialPlatform,
    deviceType: 'mobile',
    deviceModel: 'iPhone 15 Pro',
    isRotated: false,
    scale: 1,
    isFullscreen: false,
    isInteractive: true
  });

  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics | null>(null);
  const [loadStartTime, setLoadStartTime] = useState<number>(0);
  
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get current device configuration
  const getDeviceConfig = useCallback((): DeviceConfig => {
    if (state.deviceType === 'platform-specific') {
      if (state.platform === 'farcaster') return PLATFORM_CONFIGS.farcaster;
      if (state.platform === 'telegram') return PLATFORM_CONFIGS.telegram;
    }
    
    if (state.deviceType in DEVICE_CONFIGURATIONS) {
      const devices = DEVICE_CONFIGURATIONS[state.deviceType];
      return devices[state.deviceModel as keyof typeof devices] || devices[Object.keys(devices)[0] as keyof typeof devices];
    }
    
    return { width: 375, height: 667, dpr: 2 }; // Default mobile
  }, [state.deviceType, state.deviceModel, state.platform]);

  // Load preview URL
  const loadPreview = useCallback((demoUrl: string) => {
    setState(prev => ({ ...prev, status: 'loading', demoUrl }));
    setLoadStartTime(performance.now());
    
    if (iframeRef.current) {
      iframeRef.current.src = demoUrl;
    }
  }, []);

  // Handle iframe load events
  const handleIframeLoad = useCallback(() => {
    const loadTime = performance.now() - loadStartTime;
    
    setState(prev => ({ ...prev, status: 'ready' }));
    setPerformanceMetrics(prev => ({
      ...prev,
      loadTime,
      renderTime: loadTime // Simplified - in real implementation would measure actual render
    }));
  }, [loadStartTime]);

  const handleIframeError = useCallback(() => {
    setState(prev => ({ ...prev, status: 'error' }));
    toast.error('Failed to load preview');
  }, []);

  // Device controls
  const setDeviceType = useCallback((deviceType: DeviceType) => {
    const defaultModels = {
      mobile: 'iPhone 15 Pro',
      tablet: 'iPad Pro',
      desktop: 'MacBook Pro',
      'platform-specific': ''
    };
    
    setState(prev => ({
      ...prev,
      deviceType,
      deviceModel: defaultModels[deviceType],
      isRotated: false // Reset rotation when changing device
    }));
  }, []);

  const setDeviceModel = useCallback((deviceModel: string) => {
    setState(prev => ({ ...prev, deviceModel }));
  }, []);

  const toggleRotation = useCallback(() => {
    setState(prev => ({ ...prev, isRotated: !prev.isRotated }));
  }, []);

  const setScale = useCallback((scale: number) => {
    setState(prev => ({ ...prev, scale: Math.max(0.25, Math.min(2, scale)) }));
  }, []);

  const toggleFullscreen = useCallback(() => {
    setState(prev => ({ ...prev, isFullscreen: !prev.isFullscreen }));
    
    if (!state.isFullscreen && containerRef.current) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  }, [state.isFullscreen]);

  const toggleInteraction = useCallback(() => {
    setState(prev => ({ ...prev, isInteractive: !prev.isInteractive }));
  }, []);

  // Screenshot capture
  const captureScreenshot = useCallback(async (options: ScreenshotOptions = {}) => {
    if (!iframeRef.current || !state.demoUrl) {
      throw new Error('No preview loaded');
    }

    const { quality = 0.92, format = 'png', filename } = options;

    try {
      // In a real implementation, this would use html2canvas or similar
      // For now, we'll create a simple canvas representation
      const deviceConfig = getDeviceConfig();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) throw new Error('Canvas context not available');

      const width = state.isRotated ? deviceConfig.height : deviceConfig.width;
      const height = state.isRotated ? deviceConfig.width : deviceConfig.height;
      
      canvas.width = width * deviceConfig.dpr;
      canvas.height = height * deviceConfig.dpr;
      
      // Scale for device pixel ratio
      ctx.scale(deviceConfig.dpr, deviceConfig.dpr);
      
      // Draw placeholder screenshot
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, width, height);
      
      // Add device frame if needed
      if (state.deviceType === 'mobile') {
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2;
        ctx.roundRect(0, 0, width, height, 20);
        ctx.stroke();
      }
      
      // Add preview content placeholder
      ctx.fillStyle = '#ffffff';
      ctx.roundRect(10, 50, width - 20, height - 100, 8);
      ctx.fill();
      
      ctx.fillStyle = '#374151';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Preview Screenshot', width / 2, height / 2);
      
      // Convert to blob
      return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
              
              // Auto-download if filename provided
              if (filename) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }
            } else {
              reject(new Error('Failed to create screenshot'));
            }
          },
          `image/${format}`,
          quality
        );
      });
    } catch (error) {
      console.error('Screenshot capture failed:', error);
      throw error;
    }
  }, [state.demoUrl, state.isRotated, state.deviceType, getDeviceConfig]);

  // Share functionality
  const sharePreview = useCallback(async (options: ShareOptions = {}) => {
    if (!state.demoUrl) {
      throw new Error('No preview to share');
    }

    const shareData = {
      title: options.title || 'Check out my app preview',
      text: options.text || 'I built this app with the multi-platform creator',
      url: options.url || state.demoUrl
    };

    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(shareData.url);
        toast.success('Preview URL copied to clipboard!');
      }
    } catch (error) {
      // Silent fail for user cancellation
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Share failed:', error);
        toast.error('Failed to share preview');
      }
    }
  }, [state.demoUrl]);

  // Refresh preview
  const refreshPreview = useCallback(() => {
    if (iframeRef.current && state.demoUrl) {
      setState(prev => ({ ...prev, status: 'loading' }));
      setLoadStartTime(performance.now());
      iframeRef.current.src = state.demoUrl + '?refresh=' + Date.now();
    }
  }, [state.demoUrl]);

  // Open in new tab
  const openInNewTab = useCallback(() => {
    if (state.demoUrl) {
      window.open(state.demoUrl, '_blank', 'noopener,noreferrer');
    }
  }, [state.demoUrl]);

  // Simulate device interactions
  const simulateTouch = useCallback((x: number, y: number) => {
    if (!iframeRef.current || !state.isInteractive) return;
    
    try {
      const iframe = iframeRef.current;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      
      if (iframeDoc) {
        const touchEvent = new TouchEvent('touchstart', {
          touches: [{
            clientX: x,
            clientY: y,
            identifier: 0
          } as Touch],
          bubbles: true,
          cancelable: true
        });
        
        iframeDoc.dispatchEvent(touchEvent);
      }
    } catch (error) {
      console.warn('Touch simulation failed (likely CORS):', error);
    }
  }, [state.isInteractive]);

  const simulateKeyPress = useCallback((key: string) => {
    if (!iframeRef.current || !state.isInteractive) return;
    
    try {
      const iframe = iframeRef.current;
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      
      if (iframeDoc) {
        const keyEvent = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true
        });
        
        iframeDoc.dispatchEvent(keyEvent);
      }
    } catch (error) {
      console.warn('Key simulation failed (likely CORS):', error);
    }
  }, [state.isInteractive]);

  // Reset preview state
  const reset = useCallback(() => {
    setState({
      status: 'idle',
      platform: initialPlatform,
      deviceType: 'mobile',
      deviceModel: 'iPhone 15 Pro',
      isRotated: false,
      scale: 1,
      isFullscreen: false,
      isInteractive: true
    });
    setPerformanceMetrics(null);
  }, [initialPlatform]);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setState(prev => ({ 
        ...prev, 
        isFullscreen: !!document.fullscreenElement 
      }));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Current device configuration
  const deviceConfig = getDeviceConfig();
  const displayWidth = state.isRotated ? deviceConfig.height : deviceConfig.width;
  const displayHeight = state.isRotated ? deviceConfig.width : deviceConfig.height;

  return {
    // State
    ...state,
    performanceMetrics,
    deviceConfig,
    displayWidth,
    displayHeight,
    
    // Computed properties
    isLoading: state.status === 'loading',
    isReady: state.status === 'ready',
    hasError: state.status === 'error',
    canInteract: state.isInteractive && state.status === 'ready',
    
    // Device configurations for UI
    availableDevices: DEVICE_CONFIGURATIONS,
    
    // Actions
    loadPreview,
    setDeviceType,
    setDeviceModel,
    toggleRotation,
    setScale,
    toggleFullscreen,
    toggleInteraction,
    captureScreenshot,
    sharePreview,
    refreshPreview,
    openInNewTab,
    simulateTouch,
    simulateKeyPress,
    reset,
    
    // Event handlers for iframe
    handleIframeLoad,
    handleIframeError,
    
    // Refs
    iframeRef,
    containerRef
  };
}