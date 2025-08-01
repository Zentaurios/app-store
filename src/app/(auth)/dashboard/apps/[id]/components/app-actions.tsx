'use client'

import { useState } from 'react'
import { App } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useBreakpoint } from '@/hooks/use-breakpoint'
import { 
  Download,
  Upload,
  Settings,
  Trash2,
  Copy,
  ExternalLink,
  Globe,
  Github,
  Zap,
  AlertTriangle,
  Eye,
  CheckCircle
} from 'lucide-react'
import { toast } from 'react-hot-toast'

interface AppActionsProps {
  app: App
}

export function AppActions({ app }: AppActionsProps) {
  const { isMobile, isHydrated } = useBreakpoint()
  const [isDeploying, setIsDeploying] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  
  // Prevent hydration mismatch by showing desktop layout until hydrated
  const shouldShowMobile = isHydrated && isMobile

  const copyAppId = async () => {
    if (app.id) {
      await navigator.clipboard.writeText(app.id)
      setCopiedId(true)
      toast.success('App ID copied to clipboard')
      setTimeout(() => setCopiedId(false), 2000)
    }
  }

  const handleDeploy = async () => {
    setIsDeploying(true)
    try {
      const response = await fetch(`/api/apps/${app.id}/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          platform: 'vercel'
        })
      })

      if (response.ok) {
        toast.success('Deployment started!')
      } else {
        toast.error('Deployment failed')
      }
    } catch (error) {
      console.error('Deploy error:', error)
      toast.error('Deployment failed')
    } finally {
      setIsDeploying(false)
    }
  }

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const response = await fetch(`/api/apps/${app.id}/export`)
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${app.id}-export.zip`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        toast.success('App exported successfully!')
      } else {
        toast.error('Export failed')
      }
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Export failed')
    } finally {
      setIsExporting(false)
    }
  }



  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this app? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/apps/${app.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('App deleted successfully')
        window.location.href = '/dashboard/apps'
      } else {
        toast.error('Failed to delete app')
      }
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('Failed to delete app')
    }
  }

  if (shouldShowMobile) {
    // Mobile: Keep existing card layout
    return (
      <div className="space-y-4">
        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
            <CardDescription>
              Common actions for this app
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {app.demo_url && (
                <Button asChild size="sm" className="justify-start">
                  <a 
                    href={app.demo_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Demo
                  </a>
                </Button>
              )}
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={copyAppId}
                className="justify-start"
              >
                {copiedId ? (
                  <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4 mr-2" />
                )}
                {copiedId ? 'Copied!' : 'Copy ID'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Deployment */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Deployment
            </CardTitle>
            <CardDescription>
              Deploy your app to various platforms
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {app.status === 'completed' || app.status === 'deployed' ? (
              <div className="space-y-2">
                <Button 
                  onClick={handleDeploy}
                  disabled={isDeploying}
                  className="w-full justify-start"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isDeploying ? 'Deploying...' : 'Deploy to Vercel'}
                </Button>
                
                <div className="text-xs text-muted-foreground">
                  Deploy to Vercel with automatic GitHub integration
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="w-4 h-4" />
                App must be completed before deployment
              </div>
            )}
          </CardContent>
        </Card>

        {/* Export */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </CardTitle>
            <CardDescription>
              Download your app code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {app.status === 'completed' || app.status === 'deployed' ? (
              <div className="space-y-2">
                <Button 
                  variant="outline"
                  onClick={handleExport}
                  disabled={isExporting}
                  className="w-full justify-start"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {isExporting ? 'Exporting...' : 'Export as ZIP'}
                </Button>
                
                <div className="text-xs text-muted-foreground">
                  Download complete source code with all dependencies
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="w-4 h-4" />
                App must be completed before export
              </div>
            )}
          </CardContent>
        </Card>

        {/* Advanced */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Advanced
            </CardTitle>
            <CardDescription>
              Advanced app management
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              {app.v0_chat_id && (
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium">v0 Chat ID:</span> {app.v0_chat_id}
                </div>
              )}
              
              <Button 
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                className="w-full justify-start"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete App
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Desktop: Compact menu layout
  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Settings className="w-4 h-4" />
          App Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Actions */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Quick Actions
          </h4>
          <p className="text-xs text-muted-foreground mb-3">
            Common actions for this app
          </p>
          <div className="flex gap-2 mb-2">
            {app.demo_url && (
              <Button 
                asChild 
                variant="outline" 
                size="sm"
              >
                <a 
                  href={app.demo_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Open Demo
                </a>
              </Button>
            )}
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={copyAppId}
              disabled={!app.id}
            >
              {copiedId ? (
                <CheckCircle className="w-3 h-3 mr-1 text-green-600" />
              ) : (
                <Copy className="w-3 h-3 mr-1" />
              )}
              Copy ID
            </Button>
          </div>
        </div>

        <Separator />

        {/* Deployment */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Deployment
          </h4>
          <p className="text-xs text-muted-foreground mb-3">
            Deploy your app to various platforms
          </p>
          {app.status === 'completed' || app.status === 'deployed' ? (
            <div>
              <Button 
                onClick={handleDeploy}
                disabled={isDeploying}
                size="sm"
                className="w-full justify-start mb-2"
              >
                <Upload className="w-3 h-3 mr-2" />
                Deploy to Vercel
              </Button>
              <p className="text-xs text-muted-foreground">
                Deploy to Vercel with automatic GitHub integration
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="w-3 h-3" />
              App must be completed before deployment
            </div>
          )}
        </div>

        <Separator />

        {/* Export */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Export
          </h4>
          <p className="text-xs text-muted-foreground mb-3">
            Download your app code
          </p>
          {app.status === 'completed' || app.status === 'deployed' ? (
            <div>
              <Button 
                onClick={handleExport}
                disabled={isExporting}
                variant="outline"
                size="sm"
                className="w-full justify-start mb-2"
              >
                <Download className="w-3 h-3 mr-2" />
                Export as ZIP
              </Button>
              <p className="text-xs text-muted-foreground">
                Download complete source code with all dependencies
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="w-3 h-3" />
              App must be completed before export
            </div>
          )}
        </div>

        <Separator />

        {/* Advanced */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Advanced
          </h4>
          <p className="text-xs text-muted-foreground mb-3">
            Advanced app management
          </p>
          
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">v0 Chat ID:</span>
              <Badge variant="outline" className="font-mono text-xs px-1 py-0">
                {app.v0_chat_id || 'None'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Status:</span>
              <Badge 
                variant={app.status === 'completed' ? 'default' : 'secondary'}
                className="text-xs px-1 py-0"
              >
                {app.status}
              </Badge>
            </div>
          </div>
          
          <Button 
            onClick={handleDelete}
            variant="destructive"
            size="sm"
            className="w-full justify-start"
          >
            <Trash2 className="w-3 h-3 mr-2" />
            Delete App
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}