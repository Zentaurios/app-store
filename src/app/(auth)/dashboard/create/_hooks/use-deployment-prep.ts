'use client';

import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';

type DeploymentProvider = 'github' | 'vercel';
type DeploymentStatus = 'idle' | 'connecting' | 'configuring' | 'deploying' | 'completed' | 'failed';

interface GitHubConfig {
  connected: boolean;
  username?: string;
  repositories?: { name: string; url: string; private: boolean }[];
  selectedRepo?: string;
  repoVisibility: 'public' | 'private';
}

interface VercelConfig {
  connected: boolean;
  teamId?: string;
  projectId?: string;
  projectName?: string;
  domain?: string;
  customDomain?: string;
  envVars: Record<string, string>;
}

interface DeploymentConfig {
  buildCommand?: string;
  outputDirectory?: string;
  installCommand?: string;
  framework?: string;
  nodeVersion?: string;
  envVars: Record<string, string>;
}

interface DeploymentResult {
  success: boolean;
  url?: string;
  previewUrl?: string;
  error?: string;
  logs?: string[];
  deploymentId?: string;
}

interface DeploymentPrepState {
  status: DeploymentStatus;
  github: GitHubConfig;
  vercel: VercelConfig;
  config: DeploymentConfig;
  validationErrors: string[];
  deploymentResult?: DeploymentResult;
}

export function useDeploymentPrep() {
  const [state, setState] = useState<DeploymentPrepState>({
    status: 'idle',
    github: {
      connected: false,
      repoVisibility: 'public'
    },
    vercel: {
      connected: false,
      envVars: {}
    },
    config: {
      buildCommand: 'npm run build',
      outputDirectory: '.next',
      installCommand: 'npm install',
      framework: 'nextjs',
      nodeVersion: '18.x',
      envVars: {}
    },
    validationErrors: []
  });

  // GitHub OAuth Connection
  const connectGitHub = useCallback(async () => {
    setState(prev => ({ ...prev, status: 'connecting' }));
    
    try {
      // Initiate GitHub OAuth flow
      const response = await fetch('/api/auth/github/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to initiate GitHub connection');
      }

      const { authUrl } = await response.json();
      
      // Open OAuth flow in popup or redirect
      const popup = window.open(
        authUrl,
        'github-oauth',
        'width=600,height=700,scrollbars=yes,resizable=yes'
      );

      // Listen for OAuth completion
      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'github-oauth-success') {
          popup?.close();
          window.removeEventListener('message', handleMessage);
          
          setState(prev => ({
            ...prev,
            status: 'idle',
            github: {
              ...prev.github,
              connected: true,
              username: event.data.username,
              repositories: event.data.repositories
            }
          }));
          
          toast.success('GitHub connected successfully!');
        } else if (event.data.type === 'github-oauth-error') {
          popup?.close();
          window.removeEventListener('message', handleMessage);
          setState(prev => ({ ...prev, status: 'idle' }));
          toast.error('GitHub connection failed');
        }
      };

      window.addEventListener('message', handleMessage);

      // Check if popup was blocked
      if (!popup) {
        window.removeEventListener('message', handleMessage);
        // Fallback to redirect
        window.location.href = authUrl;
      }

    } catch (error) {
      console.error('GitHub connection error:', error);
      setState(prev => ({ ...prev, status: 'idle' }));
      toast.error('Failed to connect to GitHub');
    }
  }, []);

  // Vercel OAuth Connection
  const connectVercel = useCallback(async () => {
    setState(prev => ({ ...prev, status: 'connecting' }));
    
    try {
      const response = await fetch('/api/auth/vercel/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to initiate Vercel connection');
      }

      const { authUrl } = await response.json();
      
      const popup = window.open(
        authUrl,
        'vercel-oauth',
        'width=600,height=700,scrollbars=yes,resizable=yes'
      );

      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'vercel-oauth-success') {
          popup?.close();
          window.removeEventListener('message', handleMessage);
          
          setState(prev => ({
            ...prev,
            status: 'idle',
            vercel: {
              ...prev.vercel,
              connected: true,
              teamId: event.data.teamId,
              projectName: event.data.projectName
            }
          }));
          
          toast.success('Vercel connected successfully!');
        } else if (event.data.type === 'vercel-oauth-error') {
          popup?.close();
          window.removeEventListener('message', handleMessage);
          setState(prev => ({ ...prev, status: 'idle' }));
          toast.error('Vercel connection failed');
        }
      };

      window.addEventListener('message', handleMessage);

      if (!popup) {
        window.removeEventListener('message', handleMessage);
        window.location.href = authUrl;
      }

    } catch (error) {
      console.error('Vercel connection error:', error);
      setState(prev => ({ ...prev, status: 'idle' }));
      toast.error('Failed to connect to Vercel');
    }
  }, []);

  // Check connection status
  const checkConnectionStatus = useCallback(async () => {
    try {
      const [githubResponse, vercelResponse] = await Promise.all([
        fetch('/api/auth/github/status'),
        fetch('/api/auth/vercel/status')
      ]);

      if (githubResponse.ok) {
        const githubData = await githubResponse.json();
        setState(prev => ({
          ...prev,
          github: {
            ...prev.github,
            connected: githubData.connected,
            username: githubData.username,
            repositories: githubData.repositories
          }
        }));
      }

      if (vercelResponse.ok) {
        const vercelData = await vercelResponse.json();
        setState(prev => ({
          ...prev,
          vercel: {
            ...prev.vercel,
            connected: vercelData.connected,
            teamId: vercelData.teamId,
            projectName: vercelData.projectName
          }
        }));
      }
    } catch (error) {
      console.error('Failed to check connection status:', error);
    }
  }, []);

  // Create GitHub Repository
  const createGitHubRepo = useCallback(async (
    repoName: string,
    isPrivate: boolean = false,
    description?: string
  ) => {
    if (!state.github.connected) {
      throw new Error('GitHub not connected');
    }

    setState(prev => ({ ...prev, status: 'configuring' }));

    try {
      const response = await fetch('/api/creator/deployment/github/create-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: repoName,
          private: isPrivate,
          description: description || `Generated app: ${repoName}`
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create repository');
      }

      const repo = await response.json();
      
      setState(prev => ({
        ...prev,
        status: 'idle',
        github: {
          ...prev.github,
          selectedRepo: repo.name,
          repositories: [...(prev.github.repositories || []), repo]
        }
      }));

      toast.success(`Repository "${repoName}" created successfully!`);
      return repo;

    } catch (error) {
      setState(prev => ({ ...prev, status: 'idle' }));
      console.error('Failed to create GitHub repository:', error);
      toast.error(`Failed to create repository: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }, [state.github.connected]);

  // Push code to GitHub
  const pushToGitHub = useCallback(async (
    repoName: string,
    files: { path: string; content: string }[],
    commitMessage: string = 'Initial app generation'
  ) => {
    if (!state.github.connected) {
      throw new Error('GitHub not connected');
    }

    setState(prev => ({ ...prev, status: 'deploying' }));

    try {
      const response = await fetch('/api/creator/deployment/github/push-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoName,
          files,
          commitMessage
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to push code');
      }

      const result = await response.json();
      setState(prev => ({ ...prev, status: 'idle' }));
      toast.success('Code pushed to GitHub successfully!');
      return result;

    } catch (error) {
      setState(prev => ({ ...prev, status: 'idle' }));
      console.error('Failed to push to GitHub:', error);
      toast.error(`Failed to push code: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }, [state.github.connected]);

  // Configure Vercel project
  const configureVercelProject = useCallback(async (
    projectName: string,
    githubRepo: string,
    customDomain?: string
  ) => {
    if (!state.vercel.connected) {
      throw new Error('Vercel not connected');
    }

    setState(prev => ({ ...prev, status: 'configuring' }));

    try {
      const response = await fetch('/api/creator/deployment/vercel/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName,
          githubRepo,
          customDomain,
          buildCommand: state.config.buildCommand,
          outputDirectory: state.config.outputDirectory,
          installCommand: state.config.installCommand,
          framework: state.config.framework,
          nodeVersion: state.config.nodeVersion,
          envVars: { ...state.config.envVars, ...state.vercel.envVars }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to configure Vercel project');
      }

      const project = await response.json();
      
      setState(prev => ({
        ...prev,
        status: 'idle',
        vercel: {
          ...prev.vercel,
          projectId: project.id,
          projectName: project.name,
          domain: project.domain,
          customDomain
        }
      }));

      toast.success(`Vercel project "${projectName}" configured!`);
      return project;

    } catch (error) {
      setState(prev => ({ ...prev, status: 'idle' }));
      console.error('Failed to configure Vercel project:', error);
      toast.error(`Failed to configure project: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }, [state.vercel.connected, state.config, state.vercel.envVars]);

  // Deploy to Vercel
  const deployToVercel = useCallback(async () => {
    if (!state.vercel.connected || !state.vercel.projectId) {
      throw new Error('Vercel project not configured');
    }

    setState(prev => ({ ...prev, status: 'deploying' }));

    try {
      const response = await fetch('/api/creator/deployment/vercel/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: state.vercel.projectId
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to deploy to Vercel');
      }

      const deployment = await response.json();
      
      setState(prev => ({
        ...prev,
        status: 'completed',
        deploymentResult: {
          success: true,
          url: deployment.url,
          previewUrl: deployment.previewUrl,
          deploymentId: deployment.id
        }
      }));

      toast.success('Deployed to Vercel successfully!');
      return deployment;

    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'failed',
        deploymentResult: {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }));
      console.error('Failed to deploy to Vercel:', error);
      toast.error(`Deployment failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    }
  }, [state.vercel.connected, state.vercel.projectId]);

  // Update configuration
  const updateConfig = useCallback((updates: Partial<DeploymentConfig>) => {
    setState(prev => ({
      ...prev,
      config: { ...prev.config, ...updates }
    }));
  }, []);

  // Update environment variables
  const updateEnvVars = useCallback((envVars: Record<string, string>, provider: 'vercel' | 'config' = 'config') => {
    setState(prev => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        envVars: { ...prev[provider].envVars, ...envVars }
      }
    }));
  }, []);

  // Validate deployment configuration
  const validateConfig = useCallback(() => {
    const errors: string[] = [];

    if (!state.github.connected) {
      errors.push('GitHub connection required');
    }

    if (!state.vercel.connected) {
      errors.push('Vercel connection required');
    }

    if (!state.github.selectedRepo && state.github.connected) {
      errors.push('GitHub repository must be selected');
    }

    if (!state.config.buildCommand) {
      errors.push('Build command is required');
    }

    if (!state.config.outputDirectory) {
      errors.push('Output directory is required');
    }

    // Validate environment variables
    const requiredEnvVars = ['NEXT_PUBLIC_APP_URL', 'DATABASE_URL'];
    for (const envVar of requiredEnvVars) {
      if (!state.config.envVars[envVar] && !state.vercel.envVars[envVar]) {
        errors.push(`Environment variable ${envVar} is required`);
      }
    }

    setState(prev => ({ ...prev, validationErrors: errors }));
    return errors.length === 0;
  }, [state]);

  // Full deployment workflow
  const deployApp = useCallback(async (
    appName: string,
    files: { path: string; content: string }[],
    options: {
      repoVisibility?: 'public' | 'private';
      customDomain?: string;
      description?: string;
    } = {}
  ) => {
    if (!validateConfig()) {
      throw new Error('Configuration validation failed');
    }

    try {
      // 1. Create GitHub repository
      const repo = await createGitHubRepo(
        appName,
        options.repoVisibility === 'private',
        options.description
      );

      // 2. Push code to GitHub
      await pushToGitHub(repo.name, files);

      // 3. Configure Vercel project
      await configureVercelProject(
        appName,
        repo.full_name,
        options.customDomain
      );

      // 4. Deploy to Vercel
      const deployment = await deployToVercel();

      return {
        repository: repo,
        deployment,
        success: true
      };

    } catch (error) {
      console.error('Full deployment failed:', error);
      throw error;
    }
  }, [validateConfig, createGitHubRepo, pushToGitHub, configureVercelProject, deployToVercel]);

  // Reset state
  const reset = useCallback(() => {
    setState({
      status: 'idle',
      github: {
        connected: false,
        repoVisibility: 'public'
      },
      vercel: {
        connected: false,
        envVars: {}
      },
      config: {
        buildCommand: 'npm run build',
        outputDirectory: '.next',
        installCommand: 'npm install',
        framework: 'nextjs',
        nodeVersion: '18.x',
        envVars: {}
      },
      validationErrors: []
    });
  }, []);

  // Check connection status on mount
  useEffect(() => {
    checkConnectionStatus();
  }, [checkConnectionStatus]);

  return {
    // State
    status: state.status,
    github: state.github,
    vercel: state.vercel,
    config: state.config,
    validationErrors: state.validationErrors,
    deploymentResult: state.deploymentResult,
    isReady: state.github.connected && state.vercel.connected && state.validationErrors.length === 0,

    // Actions
    connectGitHub,
    connectVercel,
    checkConnectionStatus,
    createGitHubRepo,
    pushToGitHub,
    configureVercelProject,
    deployToVercel,
    updateConfig,
    updateEnvVars,
    validateConfig,
    deployApp,
    reset
  };
}