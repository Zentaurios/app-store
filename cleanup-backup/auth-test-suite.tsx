'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';

type TestStatus = 'idle' | 'running' | 'success' | 'error';

interface ApiTest {
  name: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  needsBody?: boolean;
  testData?: any;
  description: string;
}

const API_TESTS: ApiTest[] = [
  {
    name: 'Auth Test',
    endpoint: '/api/auth/test',
    method: 'GET',
    description: 'Tests custom JWT authentication system'
  },
  {
    name: 'Categories',
    endpoint: '/api/categories',
    method: 'GET',
    description: 'Public endpoint - should work without auth'
  },
  {
    name: 'Session Check',
    endpoint: '/api/auth/session',
    method: 'GET',
    description: 'Check current session status - uses server actions (replaces /api/profile/me)'
  },
  {
    name: 'Tags',
    endpoint: '/api/tags',
    method: 'GET',
    description: 'Get available tags - public endpoint'
  },
  {
    name: 'Create Tag',
    endpoint: '/api/tags',
    method: 'POST',
    needsBody: true,
    testData: {
      name: `Test Tag ${Date.now()}`,
      description: 'Test tag for auth verification',
      color: '#0052FF'
    },
    description: 'Create a new tag - requires auth'
  },
  {
    name: 'V0 Generate',
    endpoint: '/api/creator/v0/generate',
    method: 'POST',
    needsBody: true,
    testData: {
      prompt: 'Create a simple hello world app',
      appType: 'utility-app',
      selectedPlatforms: ['base-app'],
      categoryId: 1
    },
    description: 'Generate app with V0 - requires auth'
  },
  {
    name: 'GitHub Status',
    endpoint: '/api/auth/github/status',
    method: 'GET',
    description: 'Check GitHub connection status - requires auth'
  },
  {
    name: 'Vercel Status',
    endpoint: '/api/auth/vercel/status',
    method: 'GET',
    description: 'Check Vercel connection status - requires auth'
  },
  {
    name: 'RLS Bypass Test',
    endpoint: '/api/test-rls',
    method: 'POST',
    description: 'Test database operations with RLS bypass - requires auth'
  },
  {
    name: 'Check App Status',
    endpoint: '/api/creator/check-app-status?chatId=hlxqd6fnBaN',
    method: 'GET',
    description: 'Check the status of the generated app by chat ID'
  }
];

interface TestResult {
  status: TestStatus;
  response?: any;
  error?: string;
  duration?: number;
}

export function AuthTestSuite() {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [isRunning, setIsRunning] = useState(false);

  const runTest = async (test: ApiTest) => {
    const testKey = `${test.method}-${test.endpoint}`;
    
    setResults(prev => ({
      ...prev,
      [testKey]: { status: 'running' }
    }));

    const startTime = Date.now();

    try {
      const options: RequestInit = {
        method: test.method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (test.needsBody && test.testData) {
        options.body = JSON.stringify(test.testData);
      }

      const response = await fetch(test.endpoint, options);
      const data = await response.json();
      const duration = Date.now() - startTime;

      setResults(prev => ({
        ...prev,
        [testKey]: {
          status: response.ok ? 'success' : 'error',
          response: data,
          duration,
          error: response.ok ? undefined : `${response.status}: ${data.error || 'Unknown error'}`
        }
      }));
    } catch (error) {
      const duration = Date.now() - startTime;
      setResults(prev => ({
        ...prev,
        [testKey]: {
          status: 'error',
          duration,
          error: error instanceof Error ? error.message : 'Network error'
        }
      }));
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);
    setResults({});

    for (const test of API_TESTS) {
      await runTest(test);
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsRunning(false);
  };

  const getStatusIcon = (status: TestStatus) => {
    switch (status) {
      case 'running':
        return <Clock className="h-4 w-4 text-yellow-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: TestStatus) => {
    switch (status) {
      case 'running':
        return <Badge variant="secondary">Running</Badge>;
      case 'success':
        return <Badge variant="default" className="bg-green-500">Success</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Idle</Badge>;
    }
  };

  const successCount = Object.values(results).filter(r => r.status === 'success').length;
  const errorCount = Object.values(results).filter(r => r.status === 'error').length;
  const totalTests = API_TESTS.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="h-2 w-2 bg-blue-500 rounded-full" />
            API Authentication Test Suite
          </CardTitle>
          <CardDescription>
            Test all API endpoints to verify the custom JWT authentication migration is working correctly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-4 text-sm">
              <span className="text-green-600">✓ {successCount} passed</span>
              <span className="text-red-600">✗ {errorCount} failed</span>
              <span className="text-gray-600">Total: {totalTests}</span>
            </div>
            <Button 
              onClick={runAllTests} 
              disabled={isRunning}
              className="bg-[#0052FF] hover:bg-[#0052FF]/90"
            >
              {isRunning ? 'Running Tests...' : 'Run All Tests'}
            </Button>
          </div>

          <div className="space-y-3">
            {API_TESTS.map((test) => {
              const testKey = `${test.method}-${test.endpoint}`;
              const result = results[testKey];
              
              return (
                <div key={testKey} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(result?.status || 'idle')}
                      <div>
                        <div className="font-medium">{test.name}</div>
                        <div className="text-sm text-gray-600">
                          {test.method} {test.endpoint}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {result?.duration && (
                        <span className="text-xs text-gray-500">
                          {result.duration}ms
                        </span>
                      )}
                      {getStatusBadge(result?.status || 'idle')}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => runTest(test)}
                        disabled={result?.status === 'running'}
                      >
                        Test
                      </Button>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-2">{test.description}</p>
                  
                  {result?.error && (
                    <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      <strong>Error:</strong> {result.error}
                    </div>
                  )}
                  
                  {result?.response && result.status === 'success' && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                        View Response
                      </summary>
                      <pre className="mt-2 p-2 bg-gray-50 rounded text-xs overflow-auto">
                        {JSON.stringify(result.response, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
