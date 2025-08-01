'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, Sparkles, Smartphone, Rocket, Check } from 'lucide-react';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';

interface PlatformSelectorProps {
  selected: Platform;
  onSelect: (platform: Platform) => void;
  disabled?: boolean;
}

const PLATFORMS = [
  {
    id: 'base-app' as Platform,
    name: 'Base App',
    description: 'Full Web3 application',
    icon: Zap,
    color: 'border-blue-500 bg-blue-50 dark:bg-blue-950',
    iconColor: 'text-blue-600',
    features: ['OnchainKit', 'Wallet Connect', 'DeFi Ready'],
    deployTime: '~2 min'
  },
  {
    id: 'farcaster' as Platform,
    name: 'Farcaster Frame',
    description: 'Social interactive frame',
    icon: Sparkles,
    color: 'border-purple-500 bg-purple-50 dark:bg-purple-950',
    iconColor: 'text-purple-600',
    features: ['Frame Actions', 'Social Ready', 'Viral'],
    deployTime: '~1 min'
  },
  {
    id: 'telegram' as Platform,
    name: 'Telegram Mini App',
    description: 'Telegram ecosystem app',
    icon: Smartphone,
    color: 'border-sky-500 bg-sky-50 dark:bg-sky-950',
    iconColor: 'text-sky-600',
    features: ['Mini App SDK', 'Instant Access', 'Payment Ready'],
    deployTime: '~1 min'
  },
  {
    id: 'pwa' as Platform,
    name: 'Progressive Web App',
    description: 'Cross-platform installable',
    icon: Rocket,
    color: 'border-green-500 bg-green-50 dark:bg-green-950',
    iconColor: 'text-green-600',
    features: ['Offline Ready', 'Installable', 'TV Compatible'],
    deployTime: '~3 min'
  }
];

export function PlatformSelector({ selected, onSelect, disabled }: PlatformSelectorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Choose Platform</h3>
        <Badge variant="outline" className="text-xs">
          {PLATFORMS.find(p => p.id === selected)?.deployTime} deploy
        </Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {PLATFORMS.map((platform) => {
          const Icon = platform.icon;
          const isSelected = selected === platform.id;
          
          return (
            <Card
              key={platform.id}
              className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                isSelected 
                  ? `${platform.color} border-2 shadow-md` 
                  : 'hover:shadow-md border-2 border-transparent hover:border-muted'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              onClick={() => !disabled && onSelect(platform.id)}
            >
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-white/20' : 'bg-muted'}`}>
                      <Icon className={`h-5 w-5 ${isSelected ? platform.iconColor : 'text-muted-foreground'}`} />
                    </div>
                    {isSelected && (
                      <div className="p-1 rounded-full bg-white/20">
                        <Check className={`h-4 w-4 ${platform.iconColor}`} />
                      </div>
                    )}
                  </div>
                  
                  {/* Content */}
                  <div>
                    <h4 className={`font-semibold text-sm mb-1 ${isSelected ? platform.iconColor : ''}`}>
                      {platform.name}
                    </h4>
                    <p className={`text-xs ${isSelected ? 'text-current opacity-80' : 'text-muted-foreground'}`}>
                      {platform.description}
                    </p>
                  </div>
                  
                  {/* Features */}
                  <div className="space-y-1">
                    {platform.features.map((feature) => (
                      <div 
                        key={feature} 
                        className={`text-xs px-2 py-1 rounded-full ${
                          isSelected 
                            ? 'bg-white/20 text-current' 
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {feature}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
