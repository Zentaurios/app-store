'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { 
  ExternalLink, 
  Calendar, 
  User, 
  Zap, 
  Code2, 
  Globe,
  PlayCircle,
  X
} from 'lucide-react'
import { App } from '@/types'

// Temporary inline date formatter to avoid import issues
const formatModalDate = (date: string): string => {
  try {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC'
    });
  } catch {
    return 'Invalid date';
  }
};

interface AppPreviewModalProps {
  app: App | null
  isOpen: boolean
  onClose: () => void
}

const getStatusColor = (status: App['status']) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    case 'deployed':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
    case 'generating':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    case 'failed':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
    case 'draft':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
  }
}

const getStatusIcon = (status: App['status']) => {
  switch (status) {
    case 'completed':
      return <Zap className="w-4 h-4" />
    case 'deployed':
      return <Globe className="w-4 h-4" />
    case 'generating':
      return <Code2 className="w-4 h-4" />
    case 'failed':
      return <X className="w-4 h-4" />
    case 'draft':
      return <User className="w-4 h-4" />
    default:
      return <Code2 className="w-4 h-4" />
  }
}

export function AppPreviewModal({ app, isOpen, onClose }: AppPreviewModalProps) {
  if (!app) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-primary" />
            App Preview
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Info */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge className={`flex items-center gap-1 ${getStatusColor(app.status)}`}>
                  {getStatusIcon(app.status)}
                  {app.status}
                </Badge>
                {app.categories && (
                  <Badge variant="outline">
                    {app.categories.name}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                ID: {app.id}
              </p>
            </div>

            {app.demo_url && (
              <Button asChild size="sm" className="ml-4">
                <a 
                  href={app.demo_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1"
                >
                  <PlayCircle className="w-4 h-4" />
                  Live Demo
                  <ExternalLink className="w-3 h-3" />
                </a>
              </Button>
            )}
          </div>

          <Separator />

          {/* Generation Prompt */}
          {app.generation_prompt && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Generation Prompt</CardTitle>
                <CardDescription>
                  The prompt used to generate this app
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm bg-muted/50 p-3 rounded-lg">
                  {app.generation_prompt}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Legacy User Prompt (fallback) */}
          {!app.generation_prompt && app.user_prompt && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">User Prompt</CardTitle>
                <CardDescription>
                  The original prompt for this app
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm bg-muted/50 p-3 rounded-lg">
                  {app.user_prompt}
                </p>
              </CardContent>
            </Card>
          )}

          {/* App Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Category</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {app.categories && (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{app.categories.icon}</span>
                    <span className="text-sm">{app.categories.name}</span>
                  </div>
                )}
                {app.subcategories && (
                  <div className="text-xs text-muted-foreground">
                    Subcategory: {app.subcategories.name}
                  </div>
                )}
                {!app.categories && app.app_type && (
                  <Badge variant="outline" className="text-xs">
                    {app.app_type}
                  </Badge>
                )}
              </CardContent>
            </Card>

            {/* Platform Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Platforms</CardTitle>
              </CardHeader>
              <CardContent>
                {app.selected_platforms && app.selected_platforms.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {app.selected_platforms.map((platform) => (
                      <Badge key={platform} variant="secondary" className="text-xs">
                        {platform}
                      </Badge>
                    ))}
                  </div>
                ) : app.platform_type ? (
                  <Badge variant="secondary" className="text-xs">
                    {app.platform_type}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No platforms specified
                  </span>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Technical Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Technical Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block">Created</span>
                  <div className="flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    {formatModalDate(app.created_at)}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Updated</span>
                  <div className="flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    {formatModalDate(app.updated_at)}
                  </div>
                </div>
              </div>

              {app.v0_chat_id && (
                <div className="pt-2 border-t">
                  <span className="text-muted-foreground text-xs block mb-1">v0 Chat ID</span>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {app.v0_chat_id}
                  </code>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {app.demo_url && (
              <Button asChild>
                <a 
                  href={app.demo_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Demo
                </a>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
