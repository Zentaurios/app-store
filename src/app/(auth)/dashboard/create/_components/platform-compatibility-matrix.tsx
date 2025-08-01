import React, { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle, CheckCircle, Info, Lightbulb, Zap } from 'lucide-react';

export interface Platform {
  id: string;
  name: string;
  icon: string;
  description: string;
  features: string[];
  limitations: string[];
  buildTime: number; // in minutes
  deploymentSize: number; // in MB
  compatibility: {
    [key: string]: 'excellent' | 'good' | 'limited' | 'incompatible';
  };
}

export interface AppType {
  id: string;
  name: string;
  requirements: string[];
  recommendedPlatforms: string[];
  conflictingPlatforms?: string[];
}

interface PlatformCompatibilityMatrixProps {
  selectedPlatforms: string[];
  appType?: string;
  onPlatformToggle: (platformId: string) => void;
  onRecommendationApply: (platformIds: string[]) => void;
}

const platforms: Platform[] = [
  {
    id: 'farcaster',
    name: 'Farcaster Frame',
    icon: '🌐',
    description: 'Interactive social frames for Farcaster protocol',
    features: ['Social interactions', 'Wallet integration', 'Real-time updates'],
    limitations: ['Limited UI components', 'Frame size constraints'],
    buildTime: 3,
    deploymentSize: 2.1,
    compatibility: {
      'social': 'excellent',
      'defi': 'good',
      'gaming': 'limited',
      'productivity': 'limited',
      'ecommerce': 'good'
    }
  },
  {
    id: 'telegram',
    name: 'Telegram Mini App',
    icon: '💬',
    description: 'Native mini applications within Telegram',
    features: ['Telegram API', 'Bot integration', 'Payments', 'User data access'],
    limitations: ['Telegram-specific UI', 'Platform lock-in'],
    buildTime: 4,
    deploymentSize: 3.2,
    compatibility: {
      'social': 'excellent',
      'defi': 'excellent',
      'gaming': 'good',
      'productivity': 'excellent',
      'ecommerce': 'excellent'
    }
  },
  {
    id: 'pwa',
    name: 'Progressive Web App',
    icon: '📱',
    description: 'Cross-platform web application with native-like features',
    features: ['Offline support', 'Push notifications', 'App store distribution'],
    limitations: ['iOS Safari limitations', 'Battery usage'],
    buildTime: 6,
    deploymentSize: 5.8,
    compatibility: {
      'social': 'excellent',
      'defi': 'excellent',
      'gaming': 'excellent',
      'productivity': 'excellent',
      'ecommerce': 'excellent'
    }
  },
  {
    id: 'base-app',
    name: 'Base App',
    icon: '🔵',
    description: 'Native application for Base ecosystem',
    features: ['Base network integration', 'OnchainKit support', 'Wallet connectivity'],
    limitations: ['Base ecosystem only', 'Early beta features'],
    buildTime: 5,
    deploymentSize: 4.1,
    compatibility: {
      'social': 'good',
      'defi': 'excellent',
      'gaming': 'good',
      'productivity': 'good',
      'ecommerce': 'excellent'
    }
  }
];

const appTypes: AppType[] = [
  {
    id: 'social',
    name: 'Social Application',
    requirements: ['Real-time interactions', 'User profiles', 'Content sharing'],
    recommendedPlatforms: ['farcaster', 'telegram', 'pwa'],
    conflictingPlatforms: []
  },
  {
    id: 'defi',
    name: 'DeFi Application',
    requirements: ['Wallet integration', 'Transaction handling', 'Real-time prices'],
    recommendedPlatforms: ['base-app', 'telegram', 'pwa'],
    conflictingPlatforms: []
  },
  {
    id: 'gaming',
    name: 'Gaming Application',
    requirements: ['Real-time gameplay', 'Asset management', 'Leaderboards'],
    recommendedPlatforms: ['pwa', 'telegram'],
    conflictingPlatforms: ['farcaster']
  },
  {
    id: 'productivity',
    name: 'Productivity Tool',
    requirements: ['Data persistence', 'Offline support', 'Collaboration'],
    recommendedPlatforms: ['pwa', 'telegram'],
    conflictingPlatforms: []
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    requirements: ['Payment processing', 'Product catalogs', 'User accounts'],
    recommendedPlatforms: ['pwa', 'telegram', 'base-app'],
    conflictingPlatforms: ['farcaster']
  }
];

export function PlatformCompatibilityMatrix({
  selectedPlatforms,
  appType,
  onPlatformToggle,
  onRecommendationApply
}: PlatformCompatibilityMatrixProps) {
  const currentAppType = useMemo(() => 
    appTypes.find(type => type.id === appType), 
    [appType]
  );

  const recommendations = useMemo(() => {
    if (!currentAppType) return null;

    const recommended = platforms.filter(platform => 
      currentAppType.recommendedPlatforms.includes(platform.id)
    );

    const conflicts = selectedPlatforms.filter(platformId =>
      currentAppType.conflictingPlatforms?.includes(platformId)
    );

    return { recommended, conflicts };
  }, [currentAppType, selectedPlatforms]);

  const totalBuildTime = useMemo(() => {
    return selectedPlatforms.reduce((total, platformId) => {
      const platform = platforms.find(p => p.id === platformId);
      return total + (platform?.buildTime || 0);
    }, 0);
  }, [selectedPlatforms]);

  const totalDeploymentSize = useMemo(() => {
    return selectedPlatforms.reduce((total, platformId) => {
      const platform = platforms.find(p => p.id === platformId);
      return total + (platform?.deploymentSize || 0);
    }, 0);
  }, [selectedPlatforms]);

  const getCompatibilityScore = (platform: Platform): {
    score: number;
    level: 'excellent' | 'good' | 'limited' | 'incompatible';
  } => {
    if (!currentAppType) return { score: 3, level: 'good' };
    
    const compatibility = platform.compatibility[currentAppType.id] || 'good';
    const scoreMap = {
      'excellent': 4,
      'good': 3,
      'limited': 2,
      'incompatible': 1
    };
    
    return { score: scoreMap[compatibility], level: compatibility };
  };

  const getCompatibilityIcon = (level: string) => {
    switch (level) {
      case 'excellent': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'good': return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'limited': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'incompatible': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default: return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const applyRecommendations = () => {
    if (recommendations?.recommended) {
      onRecommendationApply(recommendations.recommended.map(p => p.id));
    }
  };

  return (
    <div className=\"space-y-6\">
      {/* Summary Cards */}
      <div className=\"grid grid-cols-1 md:grid-cols-3 gap-4\">
        <Card>
          <CardContent className=\"p-4\">
            <div className=\"flex items-center space-x-2\">
              <Zap className=\"w-5 h-5 text-blue-500\" />
              <div>
                <p className=\"text-sm font-medium\">Build Time</p>
                <p className=\"text-2xl font-bold\">{totalBuildTime}min</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className=\"p-4\">
            <div className=\"flex items-center space-x-2\">
              <Info className=\"w-5 h-5 text-green-500\" />
              <div>
                <p className=\"text-sm font-medium\">Total Size</p>
                <p className=\"text-2xl font-bold\">{totalDeploymentSize.toFixed(1)}MB</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className=\"p-4\">
            <div className=\"flex items-center space-x-2\">
              <CheckCircle className=\"w-5 h-5 text-purple-500\" />
              <div>
                <p className=\"text-sm font-medium\">Platforms</p>
                <p className=\"text-2xl font-bold\">{selectedPlatforms.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      {currentAppType && recommendations && (
        <Card>
          <CardHeader>
            <CardTitle className=\"flex items-center space-x-2\">
              <Lightbulb className=\"w-5 h-5\" />
              <span>Smart Recommendations</span>
            </CardTitle>
            <CardDescription>
              Based on your {currentAppType.name.toLowerCase()}, here are the optimal platforms:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className=\"space-y-4\">
              {recommendations.recommended.length > 0 && (
                <div>
                  <div className=\"flex items-center justify-between mb-2\">
                    <h4 className=\"font-medium text-green-700\">Recommended Platforms</h4>
                    <Button 
                      onClick={applyRecommendations}
                      size=\"sm\"
                      variant=\"outline\"
                    >
                      Apply All
                    </Button>
                  </div>
                  <div className=\"flex flex-wrap gap-2\">
                    {recommendations.recommended.map(platform => (
                      <Badge key={platform.id} variant=\"secondary\" className=\"bg-green-50 text-green-700\">
                        {platform.icon} {platform.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {recommendations.conflicts.length > 0 && (
                <div>
                  <h4 className=\"font-medium text-red-700 mb-2\">Potential Conflicts</h4>
                  <div className=\"flex flex-wrap gap-2\">
                    {recommendations.conflicts.map(platformId => {
                      const platform = platforms.find(p => p.id === platformId);
                      return platform ? (
                        <Badge key={platformId} variant=\"destructive\">
                          {platform.icon} {platform.name}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                  <p className=\"text-sm text-red-600 mt-1\">
                    These platforms may not work optimally with {currentAppType.name.toLowerCase()}s
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Platform Selection Grid */}
      <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">
        {platforms.map(platform => {
          const isSelected = selectedPlatforms.includes(platform.id);
          const compatibility = getCompatibilityScore(platform);
          
          return (
            <Card 
              key={platform.id} 
              className={`cursor-pointer transition-all ${
                isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:shadow-md'
              }`}
              onClick={() => onPlatformToggle(platform.id)}
            >
              <CardContent className=\"p-4\">
                <div className=\"flex items-start space-x-3\">
                  <Checkbox 
                    checked={isSelected}
                    onChange={() => onPlatformToggle(platform.id)}
                    className=\"mt-1\"
                  />
                  
                  <div className=\"flex-1 space-y-2\">
                    <div className=\"flex items-center justify-between\">
                      <div className=\"flex items-center space-x-2\">
                        <span className=\"text-xl\">{platform.icon}</span>
                        <h3 className=\"font-semibold\">{platform.name}</h3>
                      </div>
                      
                      {currentAppType && (
                        <div className=\"flex items-center space-x-1\">
                          {getCompatibilityIcon(compatibility.level)}
                          <span className=\"text-xs capitalize text-gray-600\">
                            {compatibility.level}
                          </span>
                        </div>
                      )}
                    </div>

                    <p className=\"text-sm text-gray-600\">{platform.description}</p>

                    <div className=\"flex flex-wrap gap-1\">
                      {platform.features.slice(0, 3).map((feature, index) => (
                        <Badge key={index} variant=\"outline\" className=\"text-xs\">
                          {feature}
                        </Badge>
                      ))}
                    </div>

                    <div className=\"flex items-center justify-between text-xs text-gray-500\">
                      <span>Build: {platform.buildTime}min</span>
                      <span>Size: {platform.deploymentSize}MB</span>
                    </div>

                    {platform.limitations.length > 0 && (
                      <div className=\"text-xs text-yellow-600\">
                        <strong>Note:</strong> {platform.limitations[0]}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Platform Details */}
      {selectedPlatforms.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Selected Platform Details</CardTitle>
            <CardDescription>
              Detailed breakdown of your selected platforms
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className=\"space-y-4\">
              {selectedPlatforms.map(platformId => {
                const platform = platforms.find(p => p.id === platformId);
                if (!platform) return null;

                return (
                  <div key={platformId} className=\"border rounded-lg p-4\">
                    <div className=\"flex items-center space-x-2 mb-2\">
                      <span className=\"text-lg\">{platform.icon}</span>
                      <h4 className=\"font-semibold\">{platform.name}</h4>
                    </div>
                    
                    <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">
                      <div>
                        <h5 className=\"text-sm font-medium text-green-700 mb-1\">Features</h5>
                        <ul className=\"text-sm space-y-1\">
                          {platform.features.map((feature, index) => (
                            <li key={index} className=\"flex items-center space-x-1\">
                              <CheckCircle className=\"w-3 h-3 text-green-500\" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h5 className=\"text-sm font-medium text-yellow-700 mb-1\">Limitations</h5>
                        <ul className=\"text-sm space-y-1\">
                          {platform.limitations.map((limitation, index) => (
                            <li key={index} className=\"flex items-center space-x-1\">
                              <AlertTriangle className=\"w-3 h-3 text-yellow-500\" />
                              <span>{limitation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}