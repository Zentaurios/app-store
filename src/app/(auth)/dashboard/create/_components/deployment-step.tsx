'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Github, 
  Globe, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  ExternalLink,
  Copy,
  Server,
  Zap
} from 'lucide-react';
import { Platform, GeneratedApp, DeploymentConfig } from '../_types/create-app-types';
import toast from 'react-hot-toast';

interface DeploymentStepProps {
  generatedApp: GeneratedApp;
  selectedPlatforms: Platform[];
  onDeploymentComplete: (deployments: DeploymentResult[]) => void;
  onPrevious: () => void;
}

interface DeploymentResult {
  platform: Platform;
  url: string;
  status: 'success' | 'failed' | 'pending';
  provider: string;
  deployedAt: Date;
}

interface GitHubRepo {
  name: string;
  full_name: string;
  html_url: string;
  clone_url: string;
  created_at: string;
}

interface VercelProject {
  id: string;
  name: string;
  url: string;
  targets: {
    production?: {
      url: string;
    };
  };
}

interface DeploymentProgress {
  platform: Platform;
  step: string;
  progress: number;
  status: 'pending' | 'in-progress' | 'success' | 'failed';
  url?: string;
  error?: string;
}

export function DeploymentStep({ 
  generatedApp, 
  selectedPlatforms, 
  onDeploymentComplete, 
  onPrevious 
}: DeploymentStepProps) {
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentProgress, setDeploymentProgress] = useState<DeploymentProgress[]>([]);
  const [githubConnected, setGithubConnected] = useState(false);
  const [vercelConnected, setVercelConnected] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [deploymentConfig, setDeploymentConfig] = useState<DeploymentConfig>({
    provider: 'github',
    settings: {
      repositoryName: `${generatedApp.id}-app`,
      customDomain: '',
      environmentVariables: {},
      buildSettings: {
        framework: 'nextjs',
        buildCommand: 'npm run build',
        outputDirectory: '.next',
        installCommand: 'npm install',
        nodeVersion: '18.x'
      }
    }
  });
  const [envVars, setEnvVars] = useState<Array<{ key: string; value: string; description: string }>>([
    { key: 'NEXT_PUBLIC_APP_URL', value: '', description: 'Your app\'s public URL' },
    { key: 'DATABASE_URL', value: '', description: 'Database connection string' }
  ]);

  useEffect(() => {
    checkConnections();
    initializeDeploymentProgress();
  }, [selectedPlatforms, initializeDeploymentProgress]);

  const checkConnections = async () => {
    try {
      // Check GitHub connection
      const githubResponse = await fetch('/api/auth/github/status');
      setGithubConnected(githubResponse.ok);

      // Check Vercel connection
      const vercelResponse = await fetch('/api/auth/vercel/status');
      setVercelConnected(vercelResponse.ok);
    } catch (error) {
      console.error('Failed to check connections:', error);
    }
  };

  const initializeDeploymentProgress = () => {
    const progress: DeploymentProgress[] = selectedPlatforms.map(platform => ({
      platform,
      step: 'Preparing deployment',
      progress: 0,
      status: 'pending'
    }));
    setDeploymentProgress(progress);
  };

  const connectGitHub = async () => {
    try {
      const response = await fetch('/api/auth/github/connect', {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.url) {
        window.open(data.url, 'github-auth', 'width=600,height=600');
        
        // Listen for auth completion
        const checkAuth = setInterval(async () => {
          const status = await fetch('/api/auth/github/status');
          if (status.ok) {
            setGithubConnected(true);
            clearInterval(checkAuth);
            toast.success('GitHub connected successfully!');
          }
        }, 1000);
        
        // Clear interval after 5 minutes
        setTimeout(() => clearInterval(checkAuth), 300000);
      }
    } catch (error) {
      toast.error('Failed to connect to GitHub');
    }
  };

  const connectVercel = async () => {
    try {
      const response = await fetch('/api/auth/vercel/connect', {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.url) {
        window.open(data.url, 'vercel-auth', 'width=600,height=600');
        
        // Listen for auth completion
        const checkAuth = setInterval(async () => {
          const status = await fetch('/api/auth/vercel/status');
          if (status.ok) {
            setVercelConnected(true);
            clearInterval(checkAuth);
            toast.success('Vercel connected successfully!');
          }
        }, 1000);
        
        // Clear interval after 5 minutes
        setTimeout(() => clearInterval(checkAuth), 300000);
      }
    } catch (error) {
      toast.error('Failed to connect to Vercel');
    }
  };

  const createRepository = async () => {
    try {
      const response = await fetch('/api/creator/deployment/github/create-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: deploymentConfig.settings.repositoryName,
          description: `Generated app from Base App Store`,
          private: false
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create repository');
      }

      const repo: GitHubRepo = await response.json();
      setSelectedRepo(repo);
      toast.success('Repository created successfully!');
      return repo;
    } catch (error) {
      toast.error('Failed to create repository');
      throw error;
    }
  };

  const updateDeploymentProgress = (platform: Platform, step: string, progress: number, status: DeploymentProgress['status'], url?: string, error?: string) => {
    setDeploymentProgress(prev => prev.map(p => 
      p.platform === platform 
        ? { ...p, step, progress, status, url, error }
        : p
    ));
  };

  const deployToPlatform = async (platform: Platform): Promise<DeploymentResult> => {
    updateDeploymentProgress(platform, 'Initializing deployment', 10, 'in-progress');

    try {
      // Step 1: Create or select repository
      if (!selectedRepo) {
        updateDeploymentProgress(platform, 'Creating repository', 20, 'in-progress');
        await createRepository();
      }

      // Step 2: Push code to repository
      updateDeploymentProgress(platform, 'Pushing code to repository', 40, 'in-progress');
      await pushCodeToRepo(platform);

      // Step 3: Configure deployment
      updateDeploymentProgress(platform, 'Configuring deployment settings', 60, 'in-progress');
      const deploymentUrl = await configureDeployment(platform);

      // Step 4: Trigger deployment
      updateDeploymentProgress(platform, 'Deploying application', 80, 'in-progress');
      await triggerDeployment(platform);

      // Step 5: Verify deployment
      updateDeploymentProgress(platform, 'Verifying deployment', 95, 'in-progress');
      await verifyDeployment(deploymentUrl);

      updateDeploymentProgress(platform, 'Deployment complete', 100, 'success', deploymentUrl);

      return {
        platform,
        url: deploymentUrl,
        status: 'success',
        provider: deploymentConfig.provider,
        deployedAt: new Date()
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      updateDeploymentProgress(platform, `Failed: ${errorMessage}`, 0, 'failed', undefined, errorMessage);
      
      return {
        platform,
        url: '',
        status: 'failed',
        provider: deploymentConfig.provider,
        deployedAt: new Date()
      };
    }
  };

  const pushCodeToRepo = async (platform: Platform) => {
    const response = await fetch('/api/creator/deployment/github/push-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoName: selectedRepo?.name,
        appId: generatedApp.id,
        platform,
        files: generatedApp.files || []
      })
    });

    if (!response.ok) {
      throw new Error('Failed to push code to repository');
    }
  };

  const configureDeployment = async (platform: Platform): Promise<string> => {
    const response = await fetch('/api/creator/deployment/vercel/configure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: selectedRepo?.clone_url,
        platform,
        environmentVariables: envVars.reduce((acc, env) => {
          if (env.key && env.value) {
            acc[env.key] = env.value;
          }
          return acc;
        }, {} as Record<string, string>),
        buildSettings: deploymentConfig.settings.buildSettings,
        customDomain: deploymentConfig.settings.customDomain
      })
    });

    if (!response.ok) {
      throw new Error('Failed to configure deployment');
    }

    const data = await response.json();
    return data.url;
  };

  const triggerDeployment = async (platform: Platform) => {
    const response = await fetch('/api/creator/deployment/vercel/deploy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform,
        appId: generatedApp.id
      })
    });

    if (!response.ok) {
      throw new Error('Failed to trigger deployment');
    }
  };

  const verifyDeployment = async (url: string) => {
    // Wait for deployment to be ready
    let attempts = 0;
    const maxAttempts = 30;
    
    while (attempts < maxAttempts) {
      try {
        await fetch(url, { method: 'HEAD', mode: 'no-cors' });
        // If we get here, the URL is accessible
        return true;
      } catch (error) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    throw new Error('Deployment verification timeout');
  };

  const handleDeploy = async () => {
    if (!githubConnected || !vercelConnected) {
      toast.error('Please connect both GitHub and Vercel first');
      return;
    }

    setIsDeploying(true);
    
    try {
      const deploymentResults: DeploymentResult[] = [];
      
      // Deploy to each platform sequentially
      for (const platform of selectedPlatforms) {
        const result = await deployToPlatform(platform);
        deploymentResults.push(result);
      }
      
      onDeploymentComplete(deploymentResults);
      toast.success('All deployments completed!');
    } catch (error) {
      toast.error('Deployment failed');
    } finally {
      setIsDeploying(false);
    }
  };

  const addEnvVar = () => {
    setEnvVars([...envVars, { key: '', value: '', description: '' }]);
  };

  const removeEnvVar = (index: number) => {
    setEnvVars(envVars.filter((_, i) => i !== index));
  };

  const updateEnvVar = (index: number, field: 'key' | 'value' | 'description', value: string) => {
    setEnvVars(envVars.map((env, i) => 
      i === index ? { ...env, [field]: value } : env
    ));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Deploy Your App
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Configure deployment settings and deploy to your selected platforms
        </p>
      </div>

      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Service Connections
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Github className="h-6 w-6" />
                <div>
                  <p className="font-medium">GitHub</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Repository management
                  </p>
                </div>
              </div>
              {githubConnected ? (
                <Badge variant="default" className="bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              ) : (
                <Button onClick={connectGitHub} size="sm">
                  Connect
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <Zap className="h-6 w-6" />
                <div>
                  <p className="font-medium">Vercel</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Hosting & deployment
                  </p>
                </div>
              </div>
              {vercelConnected ? (
                <Badge variant="default" className="bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              ) : (
                <Button onClick={connectVercel} size="sm">
                  Connect
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Deployment Configuration */}
      <Tabs defaultValue="repository" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="repository">Repository</TabsTrigger>
          <TabsTrigger value="environment">Environment</TabsTrigger>
          <TabsTrigger value="settings">Build Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="repository" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Repository Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="repoName">Repository Name</Label>
                <Input
                  id="repoName"
                  value={deploymentConfig.settings.repositoryName}
                  onChange={(e) => setDeploymentConfig(prev => ({
                    ...prev,
                    settings: { ...prev.settings, repositoryName: e.target.value }
                  }))}
                  placeholder="my-awesome-app"
                />
              </div>

              <div>
                <Label htmlFor="customDomain">Custom Domain (Optional)</Label>
                <Input
                  id="customDomain"
                  value={deploymentConfig.settings.customDomain}
                  onChange={(e) => setDeploymentConfig(prev => ({
                    ...prev,
                    settings: { ...prev.settings, customDomain: e.target.value }
                  }))}
                  placeholder="myapp.com"
                />
              </div>

              {selectedRepo && (
                <Alert>
                  <Github className="h-4 w-4" />
                  <AlertDescription>
                    Repository will be created at:{' '}
                    <Button 
                      variant="link" 
                      className="p-0 h-auto"
                      onClick={() => copyToClipboard(selectedRepo.html_url)}
                    >
                      {selectedRepo.full_name}
                      <Copy className="h-3 w-3 ml-1" />
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="environment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Environment Variables</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {envVars.map((env, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-3">
                    <Label>Key</Label>
                    <Input
                      value={env.key}
                      onChange={(e) => updateEnvVar(index, 'key', e.target.value)}
                      placeholder="VARIABLE_NAME"
                    />
                  </div>
                  <div className="col-span-4">
                    <Label>Value</Label>
                    <Input
                      type="password"
                      value={env.value}
                      onChange={(e) => updateEnvVar(index, 'value', e.target.value)}
                      placeholder="variable_value"
                    />
                  </div>
                  <div className="col-span-4">
                    <Label>Description</Label>
                    <Input
                      value={env.description}
                      onChange={(e) => updateEnvVar(index, 'description', e.target.value)}
                      placeholder="What this variable is for"
                    />
                  </div>
                  <div className="col-span-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeEnvVar(index)}
                    >
                      ×
                    </Button>
                  </div>
                </div>
              ))}
              <Button variant="outline" onClick={addEnvVar}>
                Add Variable
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Build Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Framework</Label>
                  <Input
                    value={deploymentConfig.settings.buildSettings?.framework || 'nextjs'}
                    onChange={(e) => setDeploymentConfig(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        buildSettings: {
                          ...prev.settings.buildSettings,
                          framework: e.target.value
                        }
                      }
                    }))}
                  />
                </div>
                <div>
                  <Label>Node Version</Label>
                  <Input
                    value={deploymentConfig.settings.buildSettings?.nodeVersion || '18.x'}
                    onChange={(e) => setDeploymentConfig(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        buildSettings: {
                          ...prev.settings.buildSettings,
                          nodeVersion: e.target.value
                        }
                      }
                    }))}
                  />
                </div>
                <div>
                  <Label>Build Command</Label>
                  <Input
                    value={deploymentConfig.settings.buildSettings?.buildCommand || 'npm run build'}
                    onChange={(e) => setDeploymentConfig(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        buildSettings: {
                          ...prev.settings.buildSettings,
                          buildCommand: e.target.value
                        }
                      }
                    }))}
                  />
                </div>
                <div>
                  <Label>Install Command</Label>
                  <Input
                    value={deploymentConfig.settings.buildSettings?.installCommand || 'npm install'}
                    onChange={(e) => setDeploymentConfig(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        buildSettings: {
                          ...prev.settings.buildSettings,
                          installCommand: e.target.value
                        }
                      }
                    }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Deployment Progress */}
      {isDeploying && (
        <Card>
          <CardHeader>
            <CardTitle>Deployment Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {deploymentProgress.map((progress) => (
                <div key={progress.platform} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Server className="h-4 w-4" />
                      <span className="font-medium capitalize">
                        {progress.platform.replace('-', ' ')}
                      </span>
                      {progress.status === 'success' && (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      )}
                      {progress.status === 'failed' && (
                        <AlertCircle className="h-4 w-4 text-red-600" />
                      )}
                      {progress.status === 'in-progress' && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                    </div>
                    {progress.url && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(progress.url, '_blank')}
                      >
                        <ExternalLink className="h-3 w-3 mr-1" />
                        View
                      </Button>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {progress.step}
                    </div>
                    <Progress value={progress.progress} className="h-2" />
                    {progress.error && (
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{progress.error}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={onPrevious} disabled={isDeploying}>
          Previous
        </Button>
        <Button 
          onClick={handleDeploy} 
          disabled={!githubConnected || !vercelConnected || isDeploying}
          className="bg-[#0052FF] hover:bg-[#0052FF]/90"
        >
          {isDeploying ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Deploying...
            </>
          ) : (
            <>
              <Globe className="h-4 w-4 mr-2" />
              Deploy App
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
