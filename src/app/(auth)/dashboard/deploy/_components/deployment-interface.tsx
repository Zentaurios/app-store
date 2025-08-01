'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Github, 
  ExternalLink, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  Rocket,
  Settings,
  Trash2,
  RefreshCw
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface GitHubConnection {
  id: string
  username: string
  email: string
  avatar_url: string
  connected_at: string
  scopes: string
}

interface Deployment {
  id: string
  app_id: string
  provider: string
  repository_url: string
  deployment_url: string
  status: 'pending' | 'building' | 'success' | 'failed'
  created_at: string
  completed_at?: string
}

interface App {
  id: string
  title: string
  description: string
  status: 'draft' | 'generating' | 'completed'
  v0_chat_id?: string
}

export function DeploymentInterface() {
  const [githubConnection, setGithubConnection] = useState<GitHubConnection | null>(null)
  const [apps, setApps] = useState<App[]>([])
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [deploying, setDeploying] = useState<string | null>(null)

  // Load user's GitHub connection and apps
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load GitHub connection
      const connectionResponse = await fetch('/api/oauth/github/status')
      if (connectionResponse.ok) {
        const connectionData = await connectionResponse.json()
        if (connectionData.connected) {
          setGithubConnection(connectionData.connection)
        }
      }

      // Load user's apps
      const appsResponse = await fetch('/api/apps')
      if (appsResponse.ok) {
        const appsData = await appsResponse.json()
        setApps(appsData.apps || [])
      }

      // Load deployments
      const deploymentsResponse = await fetch('/api/creator/deployments')
      if (deploymentsResponse.ok) {
        const deploymentsData = await deploymentsResponse.json()
        setDeployments(deploymentsData.deployments || [])
      }

    } catch (error) {
      console.error('Failed to load deployment data:', error)
      toast.error('Failed to load deployment information')
    } finally {
      setLoading(false)
    }
  }

  const connectGitHub = async () => {
    try {
      setConnecting(true)
      // Redirect to GitHub OAuth
      window.location.href = '/api/oauth/github/authorize'
    } catch (error) {
      console.error('GitHub connection failed:', error)
      toast.error('Failed to connect to GitHub')
      setConnecting(false)
    }
  }

  const disconnectGitHub = async () => {
    try {
      const response = await fetch('/api/oauth/github/disconnect', {
        method: 'POST'
      })

      if (response.ok) {
        setGithubConnection(null)
        toast.success('GitHub disconnected successfully')
      } else {
        throw new Error('Failed to disconnect')
      }
    } catch (error) {
      console.error('GitHub disconnection failed:', error)
      toast.error('Failed to disconnect GitHub')
    }
  }

  const deployApp = async (appId: string) => {
    if (!githubConnection) {
      toast.error('Please connect GitHub first')
      return
    }

    try {
      setDeploying(appId)
      
      const response = await fetch('/api/creator/deploy/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId,
          provider: 'vercel' // Default to Vercel deployment
        })
      })

      if (response.ok) {
        const data = await response.json()
        toast.success('Deployment started successfully!')
        
        // Refresh deployments
        await loadData()
        
        // Optionally redirect to deployment status
        if (data.deployment_url) {
          window.open(data.deployment_url, '_blank')
        }
      } else {
        const error = await response.json()
        throw new Error(error.message || 'Deployment failed')
      }
    } catch (error) {
      console.error('Deployment failed:', error)
      toast.error('Failed to deploy app: ' + (error as Error).message)
    } finally {
      setDeploying(null)
    }
  }

  const getDeploymentStatus = (appId: string) => {
    return deployments.find(d => d.app_id === appId)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-800 border-green-200'
      case 'failed': return 'bg-red-100 text-red-800 border-red-200'
      case 'building': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4" />
      case 'failed': return <AlertCircle className="h-4 w-4" />
      case 'building': return <Loader2 className="h-4 w-4 animate-spin" />
      case 'pending': return <RefreshCw className="h-4 w-4" />
      default: return null
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Deploy Apps</h1>
        <p className="text-muted-foreground text-lg">
          Deploy your generated apps to GitHub and Vercel
        </p>
      </div>

      {/* GitHub Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            GitHub Connection
          </CardTitle>
        </CardHeader>
        <CardContent>
          {githubConnection ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {githubConnection.avatar_url && (
                    <img 
                      src={githubConnection.avatar_url} 
                      alt={githubConnection.username}
                      className="h-10 w-10 rounded-full"
                    />
                  )}
                  <div>
                    <p className="font-medium">{githubConnection.username}</p>
                    <p className="text-sm text-muted-foreground">{githubConnection.email}</p>
                  </div>
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={loadData}>
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Refresh
                  </Button>
                  <Button variant="outline" size="sm" onClick={disconnectGitHub}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Disconnect
                  </Button>
                </div>
              </div>
              
              <div className="text-xs text-muted-foreground">
                Connected on {new Date(githubConnection.connected_at).toLocaleDateString()}
                {githubConnection.scopes && ` • Scopes: ${githubConnection.scopes}`}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Github className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Connect your GitHub account</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Connect GitHub to create repositories and deploy your apps automatically
              </p>
              <Button onClick={connectGitHub} disabled={connecting}>
                {connecting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Github className="h-4 w-4 mr-2" />
                )}
                Connect GitHub
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Apps List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="h-5 w-5" />
            Your Apps
          </CardTitle>
        </CardHeader>
        <CardContent>
          {apps.length === 0 ? (
            <div className="text-center py-8">
              <Rocket className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No apps yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create your first app to start deploying
              </p>
              <Button asChild>
                <Link href="/dashboard/create">
                  Create New App
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {apps.map((app) => {
                const deployment = getDeploymentStatus(app.id)
                const canDeploy = app.status === 'completed' && githubConnection
                
                return (
                  <div key={app.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium">{app.title}</h4>
                          <Badge 
                            className={
                              app.status === 'completed' 
                                ? 'bg-green-100 text-green-800 border-green-200'
                                : app.status === 'generating'
                                ? 'bg-blue-100 text-blue-800 border-blue-200'
                                : 'bg-gray-100 text-gray-800 border-gray-200'
                            }
                          >
                            {app.status}
                          </Badge>
                          {deployment && (
                            <Badge className={getStatusColor(deployment.status)}>
                              {getStatusIcon(deployment.status)}
                              <span className="ml-1">{deployment.status}</span>
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {app.description}
                        </p>
                        
                        {deployment && (
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {deployment.repository_url && (
                              <a 
                                href={deployment.repository_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 hover:text-primary"
                              >
                                <Github className="h-3 w-3" />
                                Repository
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {deployment.deployment_url && (
                              <a 
                                href={deployment.deployment_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 hover:text-primary"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Live Site
                              </a>
                            )}
                            <span>
                              Deployed {new Date(deployment.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {app.v0_chat_id && (
                          <Button variant="outline" size="sm" asChild>
                            <a 
                              href={`https://v0.dev/chat/${app.v0_chat_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Settings className="h-4 w-4 mr-1" />
                              Edit
                            </a>
                          </Button>
                        )}
                        
                        <Button
                          onClick={() => deployApp(app.id)}
                          disabled={!canDeploy || deploying === app.id}
                          size="sm"
                        >
                          {deploying === app.id ? (
                            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Rocket className="h-4 w-4 mr-1" />
                          )}
                          {deployment ? 'Redeploy' : 'Deploy'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deployment History */}
      {deployments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Deployments</CardTitle>
          </CardHeader>
          <CardContent>
            <Separator className="mb-4" />
            <div className="space-y-3">
              {deployments.slice(0, 5).map((deployment) => {
                const app = apps.find(a => a.id === deployment.app_id)
                return (
                  <div key={deployment.id} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <Badge className={getStatusColor(deployment.status)}>
                        {getStatusIcon(deployment.status)}
                        <span className="ml-1">{deployment.status}</span>
                      </Badge>
                      <div>
                        <p className="font-medium text-sm">{app?.title || 'Unknown App'}</p>
                        <p className="text-xs text-muted-foreground">
                          {deployment.provider} • {new Date(deployment.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {deployment.deployment_url && (
                      <Button variant="ghost" size="sm" asChild>
                        <a 
                          href={deployment.deployment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
