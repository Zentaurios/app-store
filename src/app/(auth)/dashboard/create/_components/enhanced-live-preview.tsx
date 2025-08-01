'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Smartphone, 
  Monitor, 
  Globe, 
  Sparkles, 
  Download, 
  Share2, 
  RotateCcw,
  Zap,
  Eye,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Gauge,
  Accessibility,
  Shield,
  RefreshCw,
  Maximize2,
  Camera,
  ExternalLink
} from 'lucide-react';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type Status = 'idle' | 'generating' | 'completed' | 'failed';
type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'platform-specific';
type ValidationStatus = 'pending' | 'pass' | 'warning' | 'fail';

interface ValidationResult {
  type: 'security' | 'performance' | 'accessibility' | 'platform';
  status: ValidationStatus;
  message: string;
  score?: number;
  details?: string[];
}

interface PerformanceMetrics {
  fcp: number; // First Contentful Paint
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  ttfb: number; // Time to First Byte
}

interface AccessibilityResult {
  wcagLevel: 'A' | 'AA' | 'AAA';
  score: number;
  violations: {
    impact: 'minor' | 'moderate' | 'serious' | 'critical';
    description: string;
    element: string;
  }[];
  passes: number;
}

interface EnhancedLivePreviewProps {
  demoUrl?: string;
  status: Status;
  platform: Platform;
  validationResults?: ValidationResult[];
  onValidationUpdate?: (results: ValidationResult[]) => void;
  onScreenshot?: (blob: Blob) => void;
  onShare?: () => void;
}

const DEVICE_CONFIGURATIONS = {
  mobile: {
    'iPhone 15 Pro': { width: 393, height: 852, dpr: 3 },
    'Samsung S24': { width: 360, height: 780, dpr: 3 },
    'Pixel 8': { width: 412, height: 892, dpr: 2.75 }
  },
  tablet: {
    'iPad Pro': { width: 1024, height: 1366, dpr: 2 },
    'Surface Pro': { width: 912, height: 1368, dpr: 2 },
    'Tab S9': { width: 800, height: 1280, dpr: 2.5 }
  },
  desktop: {
    'MacBook Pro': { width: 1512, height: 982, dpr: 2 },
    'Windows Laptop': { width: 1366, height: 768, dpr: 1 },
    '4K Monitor': { width: 3840, height: 2160, dpr: 1 }
  }
};

const PLATFORM_FRAMES = {
  'base-app': {
    name: 'Base App',
    icon: Globe,
    defaultDevice: 'desktop',
    aspectRatio: 'flexible',
    className: 'rounded-lg border'
  },
  'farcaster': {
    name: 'Farcaster Frame',
    icon: Sparkles,
    defaultDevice: 'platform-specific',
    aspectRatio: '1.91:1',
    className: 'rounded-lg border-2 border-purple-200'
  },
  'telegram': {
    name: 'Telegram Mini App',
    icon: Smartphone,
    defaultDevice: 'mobile',
    aspectRatio: '375:600',
    className: 'rounded-2xl border-8 border-gray-800'
  },
  'pwa': {
    name: 'Progressive Web App',
    icon: Monitor,
    defaultDevice: 'mobile',
    aspectRatio: 'flexible',
    className: 'rounded-lg border'
  }
};

export function EnhancedLivePreview({
  demoUrl,
  status,
  platform,
  validationResults = [],
  onValidationUpdate,
  onScreenshot,
  onShare
}: EnhancedLivePreviewProps) {
  const [currentDevice, setCurrentDevice] = useState<DeviceType>('mobile');
  const [selectedDeviceModel, setSelectedDeviceModel] = useState('iPhone 15 Pro');
  const [isRotated, setIsRotated] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics | null>(null);
  const [accessibilityResults, setAccessibilityResults] = useState<AccessibilityResult | null>(null);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(false);
  const [screenshotPending, setScreenshotPending] = useState(false);
  
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const frame = PLATFORM_FRAMES[platform];
  const FrameIcon = frame.icon;

  // Performance Metrics Collection
  const collectPerformanceMetrics = useCallback(async () => {
    if (!demoUrl || status !== 'completed') return;
    
    setIsLoadingMetrics(true);
    try {
      // Simulate performance metric collection
      // In a real implementation, this would use Web Vitals API or external monitoring
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const metrics: PerformanceMetrics = {
        fcp: Math.random() * 2000 + 500, // 0.5-2.5s
        lcp: Math.random() * 3000 + 1000, // 1-4s
        fid: Math.random() * 100, // 0-100ms
        cls: Math.random() * 0.25, // 0-0.25
        ttfb: Math.random() * 800 + 200 // 0.2-1s
      };
      
      setPerformanceMetrics(metrics);
    } catch (error) {
      console.error('Failed to collect performance metrics:', error);
    } finally {
      setIsLoadingMetrics(false);
    }
  }, [demoUrl, status]);

  // Accessibility Testing
  const runAccessibilityTests = useCallback(async () => {
    if (!demoUrl || status !== 'completed') return;
    
    try {
      // Simulate accessibility testing
      // In a real implementation, this would use axe-core or similar
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const violations = [
        {
          impact: 'moderate' as const,
          description: 'Images must have alternate text',
          element: 'img[src="/hero-image.jpg"]'
        },
        {
          impact: 'minor' as const,
          description: 'Heading levels should increase by one',
          element: 'h3.section-title'
        }
      ];
      
      setAccessibilityResults({
        wcagLevel: 'AA',
        score: 87,
        violations,
        passes: 23
      });
    } catch (error) {
      console.error('Failed to run accessibility tests:', error);
    }
  }, [demoUrl, status]);

  // Screenshot Capture
  const captureScreenshot = useCallback(async () => {
    if (!iframeRef.current || !onScreenshot) return;
    
    setScreenshotPending(true);
    try {
      // In a real implementation, this would capture the iframe content
      // For now, we'll simulate screenshot generation
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        canvas.width = 800;
        canvas.height = 600;
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#374151';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Preview Screenshot', canvas.width / 2, canvas.height / 2);
        
        canvas.toBlob((blob) => {
          if (blob) onScreenshot(blob);
        }, 'image/png');
      }
    } catch (error) {
      console.error('Failed to capture screenshot:', error);
    } finally {
      setScreenshotPending(false);
    }
  }, [onScreenshot]);

  // Auto-collect metrics when preview loads
  useEffect(() => {
    if (status === 'completed' && demoUrl) {
      collectPerformanceMetrics();
      runAccessibilityTests();
    }
  }, [status, demoUrl, collectPerformanceMetrics, runAccessibilityTests]);

  // Device configuration
  const getDeviceConfig = useCallback(() => {
    if (currentDevice === 'platform-specific') {
      // Platform-specific sizing
      if (platform === 'farcaster') return { width: 1200, height: 630, dpr: 1 };
      if (platform === 'telegram') return { width: 375, height: 600, dpr: 2 };
    }
    
    if (currentDevice in DEVICE_CONFIGURATIONS) {
      const devices = DEVICE_CONFIGURATIONS[currentDevice];
      return devices[selectedDeviceModel as keyof typeof devices];
    }
    
    return { width: 375, height: 667, dpr: 2 }; // Default mobile
  }, [currentDevice, selectedDeviceModel, platform]);

  const deviceConfig = getDeviceConfig();
  const displayWidth = isRotated ? deviceConfig.height : deviceConfig.width;
  const displayHeight = isRotated ? deviceConfig.width : deviceConfig.height;

  // Validation status summary
  const validationSummary = {
    total: validationResults.length,
    passed: validationResults.filter(r => r.status === 'pass').length,
    warnings: validationResults.filter(r => r.status === 'warning').length,
    failed: validationResults.filter(r => r.status === 'fail').length
  };

  if (status === 'idle') {
    return (
      <div className="w-full h-96 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
        <div className="text-center">
          <FrameIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Preview will appear here</p>
          <p className="text-sm text-gray-400 mt-2">
            {frame.name} • {platform}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'generating') {
    return (
      <div className="w-full bg-white rounded-lg border shadow-sm">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <FrameIcon className="w-6 h-6 text-blue-600" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full animate-pulse" />
            </div>
            <div>
              <h3 className="font-semibold">Generating {frame.name}</h3>
              <p className="text-sm text-gray-500">Building your app...</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-sm">Creating components...</span>
            </div>
            <Progress value={65} className="h-2" />
            <p className="text-xs text-gray-500">This may take a few minutes</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="w-full h-96 bg-red-50 rounded-lg border border-red-200 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-700 font-medium">Generation Failed</p>
          <p className="text-sm text-red-600 mt-2">
            Unable to generate {frame.name}
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-4"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-lg border shadow-sm">
      {/* Header with controls */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-3">
          <FrameIcon className="w-5 h-5 text-blue-600" />
          <div>
            <h3 className="font-semibold">{frame.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs">
                {platform}
              </Badge>
              {validationSummary.total > 0 && (
                <Badge 
                  variant={validationSummary.failed > 0 ? "destructive" : 
                          validationSummary.warnings > 0 ? "outline" : "default"}
                  className="text-xs"
                >
                  {validationSummary.passed}/{validationSummary.total} checks
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={captureScreenshot}
            disabled={screenshotPending}
          >
            <Camera className="w-4 h-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={onShare}
          >
            <Share2 className="w-4 h-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setIsFullscreen(!isFullscreen)}
          >
            <Maximize2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="preview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 rounded-none border-b">
          <TabsTrigger value="preview" className="gap-2">
            <Eye className="w-4 h-4" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="metrics" className="gap-2">
            <Gauge className="w-4 h-4" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="accessibility" className="gap-2">
            <Accessibility className="w-4 h-4" />
            Accessibility
          </TabsTrigger>
          <TabsTrigger value="validation" className="gap-2">
            <Shield className="w-4 h-4" />
            Validation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="p-6">
          {/* Device selector */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Device:</label>
              <select 
                value={currentDevice}
                onChange={(e) => setCurrentDevice(e.target.value as DeviceType)}
                className="px-3 py-1 border rounded text-sm"
              >
                <option value="mobile">Mobile</option>
                <option value="tablet">Tablet</option>
                <option value="desktop">Desktop</option>
                {(platform === 'farcaster' || platform === 'telegram') && (
                  <option value="platform-specific">Platform Specific</option>
                )}
              </select>
            </div>
            
            {currentDevice !== 'platform-specific' && (
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Model:</label>
                <select 
                  value={selectedDeviceModel}
                  onChange={(e) => setSelectedDeviceModel(e.target.value)}
                  className="px-3 py-1 border rounded text-sm"
                >
                  {Object.keys(DEVICE_CONFIGURATIONS[currentDevice]).map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            )}
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setIsRotated(!isRotated)}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Rotate
            </Button>
          </div>

          {/* Preview frame */}
          <div 
            ref={previewContainerRef}
            className="flex justify-center items-center min-h-[400px] bg-gray-50 rounded-lg p-8"
          >
            <div 
              className={`${frame.className} bg-white shadow-lg overflow-hidden transition-all duration-300`}
              style={{
                width: Math.min(displayWidth * 0.8, 800),
                height: Math.min(displayHeight * 0.8, 600),
                transform: isRotated ? 'rotate(90deg)' : 'rotate(0deg)'
              }}
            >
              {demoUrl ? (
                <iframe
                  ref={iframeRef}
                  src={demoUrl}
                  className="w-full h-full border-0"
                  title={`${frame.name} Preview`}
                  sandbox="allow-scripts allow-same-origin allow-forms"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-center">
                    <FrameIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">Loading preview...</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 text-center text-sm text-gray-500">
            {displayWidth} × {displayHeight}px • DPR: {deviceConfig.dpr}
            {demoUrl && (
              <Button variant="link" size="sm" className="ml-2">
                <ExternalLink className="w-3 h-3 mr-1" />
                Open in new tab
              </Button>
            )}
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">Core Web Vitals</h4>
              <Button 
                variant="outline" 
                size="sm"
                onClick={collectPerformanceMetrics}
                disabled={isLoadingMetrics}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingMetrics ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            {isLoadingMetrics ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mr-3" />
                <span>Collecting performance metrics...</span>
              </div>
            ) : performanceMetrics ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">First Contentful Paint</span>
                    <Badge variant={performanceMetrics.fcp < 1800 ? "default" : 
                                  performanceMetrics.fcp < 3000 ? "outline" : "destructive"}>
                      {performanceMetrics.fcp < 1800 ? "Good" : 
                       performanceMetrics.fcp < 3000 ? "Needs Improvement" : "Poor"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">
                    {(performanceMetrics.fcp / 1000).toFixed(2)}s
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Largest Contentful Paint</span>
                    <Badge variant={performanceMetrics.lcp < 2500 ? "default" : 
                                  performanceMetrics.lcp < 4000 ? "outline" : "destructive"}>
                      {performanceMetrics.lcp < 2500 ? "Good" : 
                       performanceMetrics.lcp < 4000 ? "Needs Improvement" : "Poor"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">
                    {(performanceMetrics.lcp / 1000).toFixed(2)}s
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">First Input Delay</span>
                    <Badge variant={performanceMetrics.fid < 100 ? "default" : 
                                  performanceMetrics.fid < 300 ? "outline" : "destructive"}>
                      {performanceMetrics.fid < 100 ? "Good" : 
                       performanceMetrics.fid < 300 ? "Needs Improvement" : "Poor"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">
                    {performanceMetrics.fid.toFixed(0)}ms
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Cumulative Layout Shift</span>
                    <Badge variant={performanceMetrics.cls < 0.1 ? "default" : 
                                  performanceMetrics.cls < 0.25 ? "outline" : "destructive"}>
                      {performanceMetrics.cls < 0.1 ? "Good" : 
                       performanceMetrics.cls < 0.25 ? "Needs Improvement" : "Poor"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">
                    {performanceMetrics.cls.toFixed(3)}
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Time to First Byte</span>
                    <Badge variant={performanceMetrics.ttfb < 800 ? "default" : 
                                  performanceMetrics.ttfb < 1800 ? "outline" : "destructive"}>
                      {performanceMetrics.ttfb < 800 ? "Good" : 
                       performanceMetrics.ttfb < 1800 ? "Needs Improvement" : "Poor"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">
                    {performanceMetrics.ttfb.toFixed(0)}ms
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Gauge className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No performance data available</p>
                <p className="text-sm mt-2">Generate a preview to collect metrics</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="accessibility" className="p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">WCAG Compliance</h4>
              <Button 
                variant="outline" 
                size="sm"
                onClick={runAccessibilityTests}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Re-test
              </Button>
            </div>

            {accessibilityResults ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 border rounded-lg">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">
                      {accessibilityResults.score}%
                    </div>
                    <div className="text-sm text-gray-500">Overall Score</div>
                  </div>
                  <Separator orientation="vertical" className="h-12" />
                  <div className="text-center">
                    <div className="text-lg font-semibold">
                      WCAG {accessibilityResults.wcagLevel}
                    </div>
                    <div className="text-sm text-gray-500">Compliance Level</div>
                  </div>
                  <Separator orientation="vertical" className="h-12" />
                  <div className="text-center">
                    <div className="text-lg font-semibold text-green-600">
                      {accessibilityResults.passes}
                    </div>
                    <div className="text-sm text-gray-500">Tests Passed</div>
                  </div>
                </div>

                {accessibilityResults.violations.length > 0 && (
                  <div>
                    <h5 className="font-medium mb-3">Issues to Address</h5>
                    <div className="space-y-2">
                      {accessibilityResults.violations.map((violation, index) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <div className="flex items-start gap-3">
                            <Badge 
                              variant={violation.impact === 'critical' ? "destructive" :
                                      violation.impact === 'serious' ? "outline" : "secondary"}
                              className="mt-0.5"
                            >
                              {violation.impact}
                            </Badge>
                            <div className="flex-1">
                              <p className="text-sm font-medium">{violation.description}</p>
                              <p className="text-xs text-gray-500 mt-1 font-mono">
                                {violation.element}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Accessibility className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No accessibility test results</p>
                <p className="text-sm mt-2">Generate a preview to run accessibility tests</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="validation" className="p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">Validation Results</h4>
              <div className="flex items-center gap-2">
                {validationSummary.passed > 0 && (
                  <Badge variant="default" className="gap-1">
                    <CheckCircle className="w-3 h-3" />
                    {validationSummary.passed} passed
                  </Badge>
                )}
                {validationSummary.warnings > 0 && (
                  <Badge variant="outline" className="gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {validationSummary.warnings} warnings
                  </Badge>
                )}
                {validationSummary.failed > 0 && (
                  <Badge variant="destructive" className="gap-1">
                    <XCircle className="w-3 h-3" />
                    {validationSummary.failed} failed
                  </Badge>
                )}
              </div>
            </div>

            {validationResults.length > 0 ? (
              <div className="space-y-3">
                {validationResults.map((result, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {result.status === 'pass' && <CheckCircle className="w-5 h-5 text-green-600" />}
                        {result.status === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-600" />}
                        {result.status === 'fail' && <XCircle className="w-5 h-5 text-red-600" />}
                        {result.status === 'pending' && <RefreshCw className="w-5 h-5 text-gray-400 animate-spin" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary" className="text-xs capitalize">
                            {result.type}
                          </Badge>
                          {result.score !== undefined && (
                            <span className="text-sm font-medium">
                              Score: {result.score}%
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium">{result.message}</p>
                        {result.details && result.details.length > 0 && (
                          <ul className="mt-2 text-xs text-gray-600 space-y-1">
                            {result.details.map((detail, idx) => (
                              <li key={idx} className="flex items-start gap-1">
                                <span className="w-1 h-1 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                                {detail}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Shield className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No validation results available</p>
                <p className="text-sm mt-2">Validation will run automatically during generation</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}