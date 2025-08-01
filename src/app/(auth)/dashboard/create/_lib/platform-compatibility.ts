import type { Platform, AppType, PlatformCompatibility } from '../_types/create-app-types';

// Platform compatibility matrix based on technical capabilities and use cases
const PLATFORM_COMPATIBILITY_MATRIX: Record<AppType, Record<Platform, { compatible: boolean; reason?: string }>> = {
  'web3-dapp': {
    'base-app': { compatible: true },
    'farcaster': { compatible: false, reason: 'Web3 DApps require full wallet integration not available in Farcaster frames' },
    'telegram': { compatible: true },
    'pwa': { compatible: true }
  },
  'social-app': {
    'base-app': { compatible: true },
    'farcaster': { compatible: true },
    'telegram': { compatible: true },
    'pwa': { compatible: true }
  },
  'utility-app': {
    'base-app': { compatible: true },
    'farcaster': { compatible: true },
    'telegram': { compatible: true },
    'pwa': { compatible: true }
  },
  'game': {
    'base-app': { compatible: true },
    'farcaster': { compatible: true },
    'telegram': { compatible: true },
    'pwa': { compatible: true }
  },
  'defi': {
    'base-app': { compatible: true },
    'farcaster': { compatible: false, reason: 'DeFi requires complex wallet interactions not supported in frames' },
    'telegram': { compatible: false, reason: 'DeFi requires secure wallet integration not available in Telegram mini apps' },
    'pwa': { compatible: true }
  },
  'nft': {
    'base-app': { compatible: true },
    'farcaster': { compatible: true },
    'telegram': { compatible: false, reason: 'NFT interactions require wallet signatures not supported in Telegram' },
    'pwa': { compatible: true }
  },
  'dao': {
    'base-app': { compatible: true },
    'farcaster': { compatible: false, reason: 'DAO governance requires complex voting mechanisms not suitable for frames' },
    'telegram': { compatible: false, reason: 'DAO operations require secure wallet signatures not available in Telegram' },
    'pwa': { compatible: true }
  }
};

// Get recommended platforms for an app type
export function getRecommendedPlatforms(appType: AppType): Platform[] {
  const compatible = Object.entries(PLATFORM_COMPATIBILITY_MATRIX[appType])
    .filter(([_, info]) => info.compatible)
    .map(([platform]) => platform as Platform);

  // Sort by recommendation priority
  const priorityOrder: Platform[] = ['base-app', 'farcaster', 'telegram', 'pwa'];
  
  return compatible.sort((a, b) => {
    const aIndex = priorityOrder.indexOf(a);
    const bIndex = priorityOrder.indexOf(b);
    return aIndex - bIndex;
  });
}

// Validate platform compatibility for selected app type
export function validatePlatformCompatibility(platforms: Platform[], appType: AppType): PlatformCompatibility[] {
  return platforms.map(platform => {
    const compatibility = PLATFORM_COMPATIBILITY_MATRIX[appType][platform];
    return {
      platform,
      compatible: compatibility.compatible,
      reason: compatibility.reason
    };
  });
}

// Get incompatible platforms with reasons
export function getIncompatiblePlatforms(platforms: Platform[], appType: AppType): Array<{ platform: Platform; reason: string }> {
  return platforms
    .map(platform => {
      const compatibility = PLATFORM_COMPATIBILITY_MATRIX[appType][platform];
      return {
        platform,
        compatible: compatibility.compatible,
        reason: compatibility.reason || ''
      };
    })
    .filter(({ compatible }) => !compatible)
    .map(({ platform, reason }) => ({ platform, reason }));
}

// Check if all selected platforms are compatible
export function areAllPlatformsCompatible(platforms: Platform[], appType: AppType): boolean {
  return platforms.every(platform => 
    PLATFORM_COMPATIBILITY_MATRIX[appType][platform].compatible
  );
}

// Get platform-specific deployment considerations
export function getPlatformDeploymentInfo(platform: Platform): {
  deploymentTime: string;
  complexity: 'low' | 'medium' | 'high';
  requirements: string[];
  limitations: string[];
} {
  const deploymentInfo = {
    'base-app': {
      deploymentTime: '3-5 minutes',
      complexity: 'medium' as const,
      requirements: [
        'GitHub repository',
        'Vercel account',
        'Environment variables setup',
        'OnchainKit configuration'
      ],
      limitations: [
        'Requires Base network RPC',
        'Wallet connection dependency',
        'Gas fees for transactions'
      ]
    },
    'farcaster': {
      deploymentTime: '2-3 minutes',
      complexity: 'low' as const,
      requirements: [
        'Frame metadata setup',
        'OG image optimization',
        'Action endpoints',
        'HTTPS hosting'
      ],
      limitations: [
        'Limited to 4 action buttons',
        '1200x630px image constraint',
        'No persistent state',
        'Limited user data access'
      ]
    },
    'telegram': {
      deploymentTime: '2-4 minutes',
      complexity: 'medium' as const,
      requirements: [
        'Telegram Bot API token',
        'Mini App domain verification',
        'HTTPS hosting',
        'Mobile-first design'
      ],
      limitations: [
        '375px max width',
        'Telegram-specific CSS variables',
        'Limited device access',
        'Platform-specific authentication'
      ]
    },
    'pwa': {
      deploymentTime: '4-6 minutes',
      complexity: 'high' as const,
      requirements: [
        'Service worker implementation',
        'Web app manifest',
        'HTTPS hosting',
        'Offline support',
        'Install prompt setup'
      ],
      limitations: [
        'Browser support variations',
        'iOS install limitations',
        'Storage size constraints',
        'Background sync limitations'
      ]
    }
  };

  return deploymentInfo[platform];
}

// Calculate estimated total deployment time for multiple platforms
export function calculateDeploymentTime(platforms: Platform[]): {
  minTime: number; // in minutes
  maxTime: number; // in minutes
  complexity: 'low' | 'medium' | 'high';
} {
  if (platforms.length === 0) {
    return { minTime: 0, maxTime: 0, complexity: 'low' };
  }

  const deploymentInfos = platforms.map(getPlatformDeploymentInfo);
  
  // Extract time ranges
  const times = deploymentInfos.map(info => {
    const timeStr = info.deploymentTime;
    const matches = timeStr.match(/(\d+)-(\d+)/);
    if (matches) {
      return { min: parseInt(matches[1]), max: parseInt(matches[2]) };
    }
    // Fallback for single number
    const singleMatch = timeStr.match(/(\d+)/);
    const time = singleMatch ? parseInt(singleMatch[1]) : 5;
    return { min: time, max: time };
  });

  // Calculate totals (assuming parallel deployment with setup overhead)
  const baseTime = Math.max(...times.map(t => t.max));
  const setupOverhead = (platforms.length - 1) * 0.5; // 30 seconds per additional platform
  
  const minTime = Math.ceil(baseTime + setupOverhead);
  const maxTime = Math.ceil(baseTime + setupOverhead + platforms.length);

  // Determine overall complexity
  const complexities = deploymentInfos.map(info => info.complexity);
  let overallComplexity: 'low' | 'medium' | 'high' = 'low';
  
  if (complexities.includes('high')) {
    overallComplexity = 'high';
  } else if (complexities.includes('medium')) {
    overallComplexity = 'medium';
  }

  return { minTime, maxTime, complexity: overallComplexity };
}

// Get platform-specific optimization recommendations
export function getPlatformOptimizations(platform: Platform, appType: AppType): string[] {
  const optimizations: Record<Platform, Record<AppType, string[]>> = {
    'base-app': {
      'web3-dapp': [
        'Implement proper loading states for blockchain calls',
        'Add transaction confirmation UI',
        'Include network switching prompts',
        'Optimize for mobile wallet browsers'
      ],
      'social-app': [
        'Add wallet social login integration',
        'Implement onchain reputation system',
        'Include token-gated features',
        'Add Base name resolution'
      ],
      'utility-app': [
        'Cache results to reduce RPC calls',
        'Implement offline data storage',
        'Add export/import functionality',
        'Include analytics dashboard'
      ],
      'game': [
        'Implement onchain score tracking',
        'Add NFT reward system',
        'Include leaderboard functionality',
        'Optimize for touch controls'
      ],
      'defi': [
        'Add slippage protection UI',
        'Implement price impact warnings',
        'Include portfolio tracking',
        'Add yield optimization suggestions'
      ],
      'nft': [
        'Optimize image loading and caching',
        'Add metadata validation',
        'Implement collection browsing',
        'Include rarity scoring'
      ],
      'dao': [
        'Add proposal creation interface',
        'Implement voting power display',
        'Include delegation management',
        'Add governance analytics'
      ]
    },
    'farcaster': {
      'web3-dapp': [], // Not compatible
      'social-app': [
        'Optimize for frame engagement',
        'Add viral sharing mechanics',
        'Include social proof elements',
        'Implement frame chaining'
      ],
      'utility-app': [
        'Keep functionality simple and focused',
        'Add quick action buttons',
        'Include result sharing options',
        'Optimize for mobile viewing'
      ],
      'game': [
        'Design for 4-button max interaction',
        'Add score sharing features',
        'Include multiplayer elements',
        'Implement turn-based mechanics'
      ],
      'defi': [], // Not compatible
      'nft': [
        'Showcase visual assets prominently',
        'Add mint/purchase actions',
        'Include collection browsing',
        'Implement social sharing'
      ],
      'dao': [] // Not compatible
    },
    'telegram': {
      'web3-dapp': [
        'Implement Telegram auth integration',
        'Add payment bot functionality',
        'Include notification system',
        'Optimize for Telegram UI'
      ],
      'social-app': [
        'Add group integration features',
        'Implement bot commands',
        'Include inline keyboard actions',
        'Add user verification system'
      ],
      'utility-app': [
        'Add bot command shortcuts',
        'Implement inline query support',
        'Include file sharing capabilities',
        'Add notification preferences'
      ],
      'game': [
        'Implement touch-friendly controls',
        'Add Telegram group competitions',
        'Include bot-based interactions',
        'Optimize for small screens'
      ],
      'defi': [], // Not compatible
      'nft': [], // Not compatible
      'dao': [] // Not compatible
    },
    'pwa': {
      'web3-dapp': [
        'Implement offline transaction queuing',
        'Add push notification for confirmations',
        'Include background sync for data',
        'Optimize for TV displays'
      ],
      'social-app': [
        'Add offline content browsing',
        'Implement push notifications',
        'Include background content sync',
        'Add install prompts'
      ],
      'utility-app': [
        'Implement comprehensive offline mode',
        'Add local data storage',
        'Include sync conflict resolution',
        'Optimize for all screen sizes'
      ],
      'game': [
        'Add offline game modes',
        'Implement local save states',
        'Include background music controls',
        'Optimize for various devices'
      ],
      'defi': [
        'Cache market data for offline viewing',
        'Implement price alerts',
        'Add portfolio sync',
        'Include comprehensive analytics'
      ],
      'nft': [
        'Cache NFT images for offline viewing',
        'Add collection sync',
        'Implement market notifications',
        'Include rarity analysis'
      ],
      'dao': [
        'Cache governance data',
        'Add proposal notifications',
        'Implement offline voting preparation',
        'Include analytics dashboard'
      ]
    }
  };

  return optimizations[platform][appType] || [];
}

// Export compatibility matrix for advanced use cases
export { PLATFORM_COMPATIBILITY_MATRIX };
