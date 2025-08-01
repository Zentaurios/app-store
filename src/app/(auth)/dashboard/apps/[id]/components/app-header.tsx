'use client'

import { App } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

// Temporary inline date formatter to avoid import issues
const formatHeaderDate = (date: string): string => {
  try {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
  } catch {
    return 'Invalid date';
  }
};
import { 
  ArrowLeft,
  ExternalLink,
  Code2,
  Calendar,
  Zap,
  Globe,
  User,
  X
} from 'lucide-react'
import Link from 'next/link'

interface AppHeaderProps {
  app: App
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
      return <Code2 className="w-4 h-4 animate-pulse" />
    case 'failed':
      return <X className="w-4 h-4" />
    case 'draft':
      return <User className="w-4 h-4" />
    default:
      return <Code2 className="w-4 h-4" />
  }
}

export function AppHeader({ app }: AppHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link 
          href="/dashboard/apps" 
          className="flex items-center gap-1 hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Apps
        </Link>
      </div>

      {/* Main Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-3">
          {/* Title & Status */}
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">
              {app.generation_prompt ? 
                app.generation_prompt.slice(0, 60) + (app.generation_prompt.length > 60 ? '...' : '') :
                app.user_prompt ? 
                app.user_prompt.slice(0, 60) + (app.user_prompt.length > 60 ? '...' : '') :
                'Untitled App'
              }
            </h1>
            <Badge className={`flex items-center gap-1 ${getStatusColor(app.status)}`}>
              {getStatusIcon(app.status)}
              {app.status}
            </Badge>
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              Created {formatHeaderDate(app.created_at)}
            </div>
            
            {app.categories && (
              <div className="flex items-center gap-1">
                <span className="text-lg">{app.categories.icon}</span>
                <span>{app.categories.name}</span>
              </div>
            )}
            
            {app.selected_platforms && app.selected_platforms.length > 0 && (
              <div className="flex gap-1">
                {app.selected_platforms.map((platform) => (
                  <Badge key={platform} variant="outline" className="text-xs">
                    {platform}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* App ID */}
          <div className="text-xs text-muted-foreground font-mono">
            ID: {app.id}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {app.demo_url && (
            <Button asChild>
              <a 
                href={app.demo_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open Demo
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}