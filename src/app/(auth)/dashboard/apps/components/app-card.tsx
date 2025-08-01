'use client';

import { useState, useEffect } from 'react';
import { App } from '@/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Eye, 
  RefreshCw, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ExternalLink,
  Smartphone,
  Globe,
  MessageSquare,
  Gamepad2,
  Coins,
  Users,
  Palette,
  Wrench,
  Edit
} from 'lucide-react';
import Link from 'next/link';

// Temporary inline date formatter to avoid import issues
const formatAppDate = (date: string): string => {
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

interface AppCardProps {
  app: App;
  onPreview: (app: App) => void;
  onRefresh: (appId: string) => void;
  isRefreshing: boolean;
}

const APP_TYPE_CONFIG = {
  // Legacy app types
  'web3-dapp': { label: 'Web3 DApp', icon: Coins, color: 'bg-blue-500' },
  'social-app': { label: 'Social App', icon: MessageSquare, color: 'bg-green-500' },
  'utility-app': { label: 'Utility App', icon: Wrench, color: 'bg-purple-500' },
  'game': { label: 'Game', icon: Gamepad2, color: 'bg-red-500' },
  'defi': { label: 'DeFi', icon: Coins, color: 'bg-yellow-500' },
  'nft': { label: 'NFT', icon: Palette, color: 'bg-pink-500' },
  'dao': { label: 'DAO', icon: Users, color: 'bg-indigo-500' },
  // Platform types
  'base-app': { label: 'Base App', icon: Globe, color: 'bg-blue-500' },
  'farcaster': { label: 'Farcaster', icon: MessageSquare, color: 'bg-purple-500' },
  'telegram': { label: 'Telegram', icon: MessageSquare, color: 'bg-blue-400' },
  'pwa': { label: 'PWA', icon: Smartphone, color: 'bg-green-500' },
  // Category names from database
  'games': { label: 'Games', icon: Gamepad2, color: 'bg-red-500' },
  'social': { label: 'Social', icon: MessageSquare, color: 'bg-green-500' },
  'finance': { label: 'Finance', icon: Coins, color: 'bg-yellow-500' },
  'utilities': { label: 'Utilities', icon: Wrench, color: 'bg-purple-500' },
  'productivity': { label: 'Productivity', icon: Wrench, color: 'bg-blue-600' },
  'health': { label: 'Health', icon: Users, color: 'bg-green-600' },
  'news': { label: 'News', icon: MessageSquare, color: 'bg-cyan-500' },
  'music': { label: 'Music', icon: Palette, color: 'bg-pink-500' },
  'shopping': { label: 'Shopping', icon: Globe, color: 'bg-green-600' },
  'education': { label: 'Education', icon: Users, color: 'bg-orange-500' },
  'entertainment': { label: 'Entertainment', icon: Gamepad2, color: 'bg-purple-600' },
  'art': { label: 'Art', icon: Palette, color: 'bg-pink-500' },
};

const PLATFORM_CONFIG = {
  'base-app': { label: 'Base App', icon: Globe },
  'farcaster': { label: 'Farcaster', icon: MessageSquare },
  'telegram': { label: 'Telegram', icon: MessageSquare },
  'pwa': { label: 'PWA', icon: Smartphone },
};

const STATUS_CONFIG = {
  draft: {
    label: 'Draft',
    icon: Clock,
    variant: 'secondary' as const,
    color: 'text-gray-600 bg-gray-50 border-gray-200'
  },
  generating: { 
    label: 'Generating', 
    icon: Clock, 
    variant: 'secondary' as const,
    color: 'text-yellow-600 bg-yellow-50 border-yellow-200'
  },
  completed: { 
    label: 'Completed', 
    icon: CheckCircle, 
    variant: 'success' as const,
    color: 'text-green-600 bg-green-50 border-green-200'
  },
  failed: { 
    label: 'Failed', 
    icon: XCircle, 
    variant: 'destructive' as const,
    color: 'text-red-600 bg-red-50 border-red-200'
  },
  deployed: {
    label: 'Deployed',
    icon: CheckCircle,
    variant: 'success' as const,
    color: 'text-blue-600 bg-blue-50 border-blue-200'
  },
};

export function AppCard({ app, onPreview, onRefresh, isRefreshing }: AppCardProps) {
  // Helper functions to handle both old and new field formats
  const getAppType = () => {
    if (app.categories?.name) {
      return app.categories.name.toLowerCase();
    }
    if (app.app_type) {
      return app.app_type;
    }
    if (app.platform_type) {
      return app.platform_type;
    }
    return 'utility-app';
  };
  
  const getUserPrompt = () => {
    const prompt = app.user_prompt || app.generation_prompt || 'No description available';
    
    // Extract user request from the full specification if it exists
    const userRequestMatch = prompt.match(/## USER REQUEST:\s*([^#]+)/i);
    if (userRequestMatch) {
      return userRequestMatch[1].trim();
    }
    
    // If it's a long specification, truncate it
    if (prompt.length > 200) {
      return prompt.substring(0, 200) + '...';
    }
    
    return prompt;
  };
  
  const getSelectedPlatforms = () => {
    if (app.selected_platforms && app.selected_platforms.length > 0) {
      return app.selected_platforms;
    }
    if (app.platform_type) {
      return [app.platform_type];
    }
    return ['base-app'];
  };
  
  // Get configs
  const appType = getAppType();
  const appTypeConfig = APP_TYPE_CONFIG[appType as keyof typeof APP_TYPE_CONFIG] || APP_TYPE_CONFIG['utility-app'];
  const statusConfig = STATUS_CONFIG[app.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG['draft'];
  const AppTypeIcon = appTypeConfig.icon;
  const StatusIcon = statusConfig.icon;

  // Button logic
  const getButtonText = () => {
    switch (app.status) {
      case 'completed':
      case 'deployed':
        return 'Manage';
      case 'generating':
        return 'View Progress';
      case 'failed':
        return 'View Details';
      default:
        return 'Continue';
    }
  };

  const isCompleted = app.status === 'completed' || app.status === 'deployed';
  const hasDemo = !!app.demo_url;
  const isGenerating = app.status === 'generating';

  const handlePreview = () => {
    if (isCompleted && hasDemo) {
      onPreview(app);
    }
  };

  const handleRefresh = () => {
    onRefresh(app.id);
  };

  const truncatePrompt = (prompt: string, maxLength: number = 100) => {
    return prompt.length > maxLength ? `${prompt.slice(0, maxLength)}...` : prompt;
  };

  return (
    <Card className="h-full flex flex-col hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className={`p-2 rounded-lg ${appTypeConfig.color} text-white flex-shrink-0`}>
              <AppTypeIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-sm leading-tight truncate">
                {app.categories?.name || appTypeConfig.label}
              </h3>
              <p className="text-xs text-muted-foreground">
                {app.subcategories?.name || 'No subcategory'}
              </p>
            </div>
          </div>
          
          <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${statusConfig.color}`}>
            <StatusIcon className="w-3 h-3" />
            {statusConfig.label}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-3">
        {/* User Prompt */}
        <div className="mb-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            &quot;{truncatePrompt(getUserPrompt())}&quot;
          </p>
        </div>

        {/* Platforms */}
        {getSelectedPlatforms().length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {getSelectedPlatforms().map((platform) => {
                const platformConfig = PLATFORM_CONFIG[platform as keyof typeof PLATFORM_CONFIG];
                if (!platformConfig) return null;
                
                return (
                  <Badge 
                    key={platform} 
                    variant="outline" 
                    className="text-xs px-2 py-0.5"
                  >
                    {platformConfig.label}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}

        {/* Timestamp - use stable format */}
        {app.created_at && (
          <div className="text-xs text-muted-foreground">
            Created {formatAppDate(app.created_at)}
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-0">
        <div className="flex gap-2 w-full">
          {/* Main manage button */}
          <Button
            asChild
            className="flex-1"
            size="sm"
            variant={isCompleted ? 'default' : 'outline'}
          >
            <Link href={`/dashboard/apps/${app.id}`}>
              <Edit className="w-4 h-4 mr-2" />
              {getButtonText()}
            </Link>
          </Button>
          
          {/* Preview button */}
          {isCompleted && hasDemo && (
            <Button
              onClick={handlePreview}
              variant="outline"
              size="sm"
              className="px-3"
            >
              <Eye className="w-4 h-4" />
            </Button>
          )}
          
          {/* External link */}
          {isCompleted && hasDemo && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="px-3"
            >
              <Link href={app.demo_url ?? '#'} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
              </Link>
            </Button>
          )}
          
          {/* Refresh button */}
          {isGenerating && (
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing}
              variant="outline"
              size="sm"
              className="px-3"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
