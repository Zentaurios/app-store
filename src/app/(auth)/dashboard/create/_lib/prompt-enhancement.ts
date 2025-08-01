import type { Platform, AppType, CategorySelection } from '../_types/create-app-types';
import type { Category as DBCategory, Subcategory as DBSubcategory, Tag as DBTag } from '@/types/database';

export interface PromptEnhancementConfig {
  userPrompt: string;
  appType: AppType;
  selectedPlatforms: Platform[];
  categorySelection: CategorySelection;
  subcategory?: string;
  tags?: string[];
  categoryContext?: {
    name: string;
    description: string;
    color: string;
  };
}

// Enhanced prompt function with database schema support
export async function enhancePrompt(config: {
  userPrompt: string;
  appType: AppType;
  platforms: Platform[];
  category: string; // Legacy compatibility - slug
  subcategory?: string;
  tags?: string[];
  categoryContext?: {
    name: string;
    description: string;
    color: string;
  };
}): Promise<string> {
  return buildEnhancedPrompt({
    userPrompt: config.userPrompt,
    appType: config.appType,
    selectedPlatforms: config.platforms,
    categorySelection: {
      category: config.categoryContext ? {
        id: 'temp-id',
        name: config.categoryContext.name,
        slug: config.category,
        description: config.categoryContext.description,
        icon: '📱',
        color: config.categoryContext.color,
        sort_order: 0,
        active: true,
        app_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as DBCategory : null,
      subcategory: null,
      tags: []
    },
    subcategory: config.subcategory,
    tags: config.tags
  });
}

// App type specific enhancements with category context
const APP_TYPE_ENHANCEMENTS = {
  'web3-dapp': {
    manifest: 'Decentralized Web3 application with blockchain integration and modern UX',
    restrictions: 'Must include wallet connectivity, transaction handling, and security measures',
    requirements: 'OnchainKit integration, Base network support, gas optimization, error boundaries',
    features: ['Wallet connection', 'Transaction handling', 'Smart contract integration', 'Gas optimization'],
    categorySpecific: {
      'finance': ['DeFi protocols', 'Yield farming', 'Token swapping', 'Portfolio tracking'],
      'games': ['Play-to-earn mechanics', 'NFT rewards', 'Tournament systems', 'Leaderboards'],
      'social': ['Social trading', 'Community governance', 'Reputation systems', 'Content monetization'],
      'utilities': ['Multi-sig wallets', 'Transaction tools', 'Analytics dashboards', 'Security features']
    }
  },
  'social-app': {
    manifest: 'Social platform with community interaction and engagement features',
    restrictions: 'Must include user profiles, social sharing, and real-time interactions',
    requirements: 'User authentication, social feeds, notification system, responsive design',
    features: ['User profiles', 'Social feeds', 'Real-time chat', 'Content sharing'],
    categorySpecific: {
      'social': ['Community building', 'Discussion forums', 'User connections', 'Content curation'],
      'entertainment': ['Content discovery', 'Trending topics', 'Viral sharing', 'User-generated content'],
      'education': ['Learning communities', 'Study groups', 'Knowledge sharing', 'Peer tutoring'],
      'art': ['Creator showcases', 'Portfolio galleries', 'Collaboration tools', 'Art challenges']
    }
  },
  'utility-app': {
    manifest: 'Helpful tool or productivity application with practical functionality',
    restrictions: 'Must include intuitive UI, efficient workflows, and mobile optimization',
    requirements: 'Clean interface, performance optimization, accessibility compliance',
    features: ['Intuitive UI', 'Workflow automation', 'Data management', 'Export capabilities'],
    categorySpecific: {
      'utilities': ['Tool integration', 'Automation workflows', 'Data processing', 'System optimization'],
      'productivity': ['Task management', 'Time tracking', 'Collaboration tools', 'Project planning'],
      'finance': ['Expense tracking', 'Budget planning', 'Investment analysis', 'Financial reporting'],
      'health': ['Health tracking', 'Wellness monitoring', 'Goal setting', 'Progress analytics']
    }
  },
  'game': {
    manifest: 'Interactive gaming application with engaging gameplay mechanics',
    restrictions: 'Must include score tracking, user progress, and mobile-optimized controls',
    requirements: 'Game state management, touch/keyboard controls, performance optimization',
    features: ['Score system', 'Progress tracking', 'Leaderboards', 'Touch controls'],
    categorySpecific: {
      'games': ['Multiplayer features', 'Achievement systems', 'Tournament modes', 'Social gaming'],
      'education': ['Educational gameplay', 'Learning objectives', 'Progress assessment', 'Skill development'],
      'entertainment': ['Casual gameplay', 'Quick sessions', 'Viral mechanics', 'Social sharing'],
      'finance': ['Trading simulations', 'Investment games', 'Economic modeling', 'Market dynamics']
    }
  },
  'defi': {
    manifest: 'Decentralized finance application with DeFi and Web3 capabilities',
    restrictions: 'Must include wallet integration, transaction handling, and security measures',
    requirements: 'OnchainKit integration, Base network support, DeFi protocols, security best practices',
    features: ['Token swapping', 'Liquidity pools', 'Yield farming', 'Portfolio tracking'],
    categorySpecific: {
      'finance': ['Advanced trading', 'Risk management', 'Portfolio optimization', 'Market analysis'],
      'utilities': ['DeFi tools', 'Protocol analytics', 'Risk assessment', 'Automation features'],
      'social': ['Social trading', 'Investment groups', 'Strategy sharing', 'Community governance']
    }
  },
  'nft': {
    manifest: 'NFT-focused application with marketplace or utility features',
    restrictions: 'Must include NFT display, metadata handling, and marketplace functionality',
    requirements: 'OnchainKit integration, NFT standards support, image optimization',
    features: ['NFT gallery', 'Marketplace', 'Minting interface', 'Collection management'],
    categorySpecific: {
      'art': ['Artist showcases', 'Creative tools', 'Collection curation', 'Art discovery'],
      'entertainment': ['Gaming NFTs', 'Collectibles', 'Virtual worlds', 'Character systems'],
      'music': ['Music NFTs', 'Artist platforms', 'Royalty systems', 'Fan engagement'],
      'utilities': ['NFT utilities', 'Access tokens', 'Membership systems', 'Governance tokens']
    }
  },
  'dao': {
    manifest: 'Decentralized autonomous organization tool with governance features',
    restrictions: 'Must include voting mechanisms, proposal systems, and member management',
    requirements: 'OnchainKit integration, governance contracts, proposal interface',
    features: ['Proposal creation', 'Voting system', 'Member management', 'Treasury tracking'],
    categorySpecific: {
      'finance': ['Treasury management', 'Investment decisions', 'Fund allocation', 'Financial governance'],
      'social': ['Community governance', 'Member onboarding', 'Discussion platforms', 'Consensus building'],
      'utilities': ['Governance tools', 'Proposal templates', 'Voting analytics', 'Delegation systems']
    }
  }
};

// Platform specific context and constraints
const PLATFORM_ENHANCEMENTS = {
  'base-app': {
    context: 'Full Web3 application optimized for Base blockchain',
    requirements: 'OnchainKit integration, wallet connectivity, gas optimization',
    constraints: 'Must work with Base network RPC, mobile responsive, Base brand colors (#0052FF)',
    techStack: 'Next.js 15 with App Router, React 19, TypeScript, Tailwind CSS, OnchainKit',
    deployment: 'Vercel deployment ready with proper environment variables'
  },
  'farcaster': {
    context: 'Interactive frame for Farcaster social platform',
    requirements: 'Frame metadata, action buttons (max 4), social integration',
    constraints: '1200x630px dimensions, OG meta tags, Frame POST endpoints, 1.91:1 aspect ratio',
    techStack: 'Next.js 15, Farcaster Frame SDK, proper meta tags',
    deployment: 'Frame-compatible hosting with proper endpoints'
  },
  'telegram': {
    context: 'Mini application for Telegram ecosystem',
    requirements: 'Telegram WebApp SDK, bot integration, mobile-first design',
    constraints: '375px max width, Telegram auth, haptic feedback, Telegram CSS variables',
    techStack: 'Next.js 15, @twa-dev/sdk, Telegram Mini App API',
    deployment: 'HTTPS required, Telegram Bot API integration'
  },
  'pwa': {
    context: 'Installable progressive web application',
    requirements: 'Service worker, app manifest, offline support',
    constraints: 'Cross-device compatibility, installable, TV support (4K), push notifications',
    techStack: 'Next.js 15, PWA optimization, service worker, web app manifest',
    deployment: 'PWA-compliant hosting with service worker support'
  }
};

// Category-specific enhancement patterns
const CATEGORY_ENHANCEMENTS = {
  'games': {
    features: ['Leaderboards', 'Achievement systems', 'Progress tracking', 'Social sharing'],
    patterns: ['Game state management', 'Touch controls', 'Performance optimization', 'Mobile gameplay'],
    considerations: ['Battery efficiency', 'Quick loading', 'Offline gameplay', 'Social features']
  },
  'social': {
    features: ['User profiles', 'Social feeds', 'Real-time messaging', 'Content sharing'],
    patterns: ['Social authentication', 'Activity feeds', 'Notification systems', 'Privacy controls'],
    considerations: ['Content moderation', 'User safety', 'Privacy protection', 'Community guidelines']
  },
  'finance': {
    features: ['Secure transactions', 'Portfolio tracking', 'Real-time data', 'Risk management'],
    patterns: ['Financial data visualization', 'Transaction handling', 'Security measures', 'Regulatory compliance'],
    considerations: ['Data accuracy', 'Security audits', 'Regulatory compliance', 'User education']
  },
  'utilities': {
    features: ['Workflow automation', 'Data processing', 'Integration APIs', 'Productivity tools'],
    patterns: ['Efficient algorithms', 'Batch processing', 'API integrations', 'User workflows'],
    considerations: ['Performance optimization', 'Scalability', 'Reliability', 'User efficiency']
  },
  'productivity': {
    features: ['Task management', 'Collaboration tools', 'Time tracking', 'Project planning'],
    patterns: ['Workflow management', 'Team collaboration', 'Progress tracking', 'Goal setting'],
    considerations: ['User productivity', 'Team efficiency', 'Integration capabilities', 'Cross-platform sync']
  },
  'health': {
    features: ['Health tracking', 'Progress monitoring', 'Goal setting', 'Data visualization'],
    patterns: ['Health data management', 'Privacy protection', 'Wearable integration', 'Progress analytics'],
    considerations: ['Data privacy', 'Medical accuracy', 'User motivation', 'Health regulations']
  },
  'news': {
    features: ['Content aggregation', 'Real-time updates', 'Personalization', 'Social sharing'],
    patterns: ['Content curation', 'Real-time feeds', 'User preferences', 'Content discovery'],
    considerations: ['Content accuracy', 'Source credibility', 'Update frequency', 'User engagement']
  },
  'music': {
    features: ['Audio playback', 'Playlist management', 'Social sharing', 'Discovery features'],
    patterns: ['Audio streaming', 'Playlist creation', 'Social features', 'Content discovery'],
    considerations: ['Audio quality', 'Licensing compliance', 'Social features', 'Artist support']
  },
  'shopping': {
    features: ['Product catalogs', 'Shopping cart', 'Payment processing', 'Order tracking'],
    patterns: ['E-commerce workflows', 'Payment integration', 'Inventory management', 'User accounts'],
    considerations: ['Security compliance', 'Payment processing', 'User trust', 'Mobile commerce']
  },
  'education': {
    features: ['Learning modules', 'Progress tracking', 'Interactive content', 'Assessment tools'],
    patterns: ['Learning management', 'Progress analytics', 'Content delivery', 'User engagement'],
    considerations: ['Learning effectiveness', 'User engagement', 'Accessibility', 'Content quality']
  },
  'entertainment': {
    features: ['Content discovery', 'User engagement', 'Social features', 'Personalization'],
    patterns: ['Content recommendation', 'User interaction', 'Social sharing', 'Engagement metrics'],
    considerations: ['User engagement', 'Content variety', 'Social features', 'Entertainment value']
  },
  'art': {
    features: ['Gallery displays', 'Creation tools', 'Portfolio management', 'Community features'],
    patterns: ['Visual presentation', 'Creative workflows', 'Portfolio organization', 'Artist networking'],
    considerations: ['Visual quality', 'Creative freedom', 'Artist support', 'Community building']
  }
};

export function buildEnhancedPrompt(config: PromptEnhancementConfig): string {
  const {
    userPrompt,
    appType,
    selectedPlatforms,
    categorySelection,
    subcategory,
    tags = []
  } = config;
  
  const primaryPlatform = selectedPlatforms[0] || 'base-app';
  const category = categorySelection.category;
  const appTypeContext = APP_TYPE_ENHANCEMENTS[appType];
  const platformContexts = selectedPlatforms.map(p => PLATFORM_ENHANCEMENTS[p]);
  const primaryPlatformContext = PLATFORM_ENHANCEMENTS[primaryPlatform];

  // Get category-specific enhancements
  const categoryKey = category?.slug || 'utilities';
  const categoryContext = CATEGORY_ENHANCEMENTS[categoryKey as keyof typeof CATEGORY_ENHANCEMENTS] || CATEGORY_ENHANCEMENTS.utilities;
  const categorySpecificFeatures = appTypeContext.categorySpecific?.[categoryKey as keyof typeof appTypeContext.categorySpecific] || [];

  // Build tag context
  const tagContext = tags.length > 0 ? `
### Tag-Specific Requirements:
${tags.map(tag => `- Integrate features related to "${tag}"`).join('\n')}
` : '';

  // Build subcategory context
  const subcategoryContext = subcategory ? `
### Subcategory Focus:
- Optimize for "${subcategory}" specific use cases and patterns
- Include specialized features commonly found in ${subcategory.toLowerCase()} applications
` : '';

  return `# ${appTypeContext.manifest}${category ? ` for ${category.name}` : ''}

## USER REQUEST:
${userPrompt}

## APP SPECIFICATION:
- **Category**: ${category?.name || 'General'}${category?.description ? ` - ${category.description}` : ''}
${subcategory ? `- **Subcategory**: ${subcategory}` : ''}
- **Type**: ${appType.toUpperCase().replace('-', ' ')}
- **Primary Platform**: ${primaryPlatform}
- **Target Platforms**: ${selectedPlatforms.join(', ')}
${tags.length > 0 ? `- **Tags**: ${tags.join(', ')}` : ''}

## TECHNICAL REQUIREMENTS:
- **Framework**: Next.js 15 with App Router and React 19
- **Language**: TypeScript with strict mode enabled
- **Styling**: Tailwind CSS with Base brand colors${category?.color ? ` and category accent (${category.color})` : ''}
- **Primary Platform Tech**: ${primaryPlatformContext.techStack}

### Core Features Required:
${appTypeContext.features.map(f => `- ${f}`).join('\n')}

### Category-Specific Features (${category?.name || 'General'}):
${categoryContext.features.map(f => `- ${f}`).join('\n')}

${categorySpecificFeatures.length > 0 ? `### ${appType.toUpperCase()} + ${category?.name.toUpperCase()} Integration:
${categorySpecificFeatures.map(f => `- ${f}`).join('\n')}` : ''}

${tagContext}${subcategoryContext}

### Platform-Specific Requirements:
${platformContexts.map(p => `- **${p.context}**: ${p.requirements}`).join('\n')}

## DEVELOPMENT CONSTRAINTS:
- **App Type Constraints**: ${appTypeContext.restrictions}
- **Category Patterns**: ${categoryContext.patterns.join(', ')}
- **Platform Constraints**: ${platformContexts.map(p => p.constraints).join(' | ')}
- **Base Network**: Must support Base mainnet (Chain ID: 8453)
- **Mobile First**: Responsive design for all screen sizes
- **Performance**: Core Web Vitals optimized
- **Accessibility**: WCAG 2.1 AA compliance

### Category Considerations (${category?.name || 'General'}):
${categoryContext.considerations.map(c => `- ${c}`).join('\n')}

## IMPLEMENTATION REQUIREMENTS:
${appTypeContext.requirements}

### Essential Development Standards:
- Error boundaries and comprehensive loading states
- Proper TypeScript types and interfaces throughout
- Semantic HTML structure with proper ARIA labels
- SEO optimization with complete meta tags
- Responsive breakpoints for all device sizes
- Modern state management patterns (React 19)
- Form validation with user-friendly feedback
- Performance optimization and code splitting

### Platform Deployment Optimizations:
${platformContexts.map((p, i) => `**${selectedPlatforms[i]}**: ${p.deployment}`).join('\n')}

## DESIGN & BRAND GUIDELINES:
- **Brand**: Follow Base brand kit guidelines strictly
- **Colors**: Primary #0052FF${category?.color ? `, category accent ${category.color}` : ''}, neutral grays and whites for backgrounds
- **Typography**: Modern, readable fonts with clear hierarchy
- **Layout**: Clean, minimal design with intuitive navigation${category ? ` optimized for ${category.name.toLowerCase()} use cases` : ''}
- **Components**: Reusable, well-structured component architecture
- **Animation**: Subtle, performance-optimized transitions

${category ? `### ${category.name} Category Design Patterns:
- Follow established ${category.name.toLowerCase()} app conventions and user expectations
- Implement ${category.name.toLowerCase()}-specific navigation patterns
- Use appropriate iconography and visual metaphors for ${category.name.toLowerCase()}
- Optimize for ${category.name.toLowerCase()} user workflows and use cases` : ''}

## QUALITY STANDARDS:
- Production-ready code quality with proper error handling
- Comprehensive testing considerations built-in
- Security best practices for Web3 applications
- Cross-browser compatibility (Chrome, Safari, Firefox, Edge)
- Performance optimized for mobile devices
- Accessibility features for inclusive user experience

## PLATFORM-SPECIFIC OPTIMIZATIONS:
${selectedPlatforms.map(platform => {
  const info = PLATFORM_ENHANCEMENTS[platform];
  return `### ${platform.toUpperCase()}:
- Context: ${info.context}
- Requirements: ${info.requirements}
- Constraints: ${info.constraints}
- Tech Stack: ${info.techStack}`;
}).join('\n\n')}

${tags.length > 0 ? `## TAG-DRIVEN FEATURES:
${tags.map(tag => `### "${tag}" Integration:
- Research and implement features commonly associated with "${tag}"
- Follow best practices for ${tag}-related functionality
- Ensure seamless integration with the overall app experience`).join('\n\n')}` : ''}

Create a fully functional, production-ready application that exceeds user expectations and delivers an exceptional ${category?.name.toLowerCase() || 'application'} experience across all target platforms. Focus on modern Web3 UX patterns, seamless onboarding, and platform-native feel while maintaining the specific requirements and conventions of the ${category?.name || 'selected'} category.`;
}

export function getPlatformCompatibility(appType: AppType): Platform[] {
  const compatibility = {
    'web3-dapp': ['base-app', 'telegram', 'pwa'],
    'social-app': ['farcaster', 'telegram', 'pwa'],
    'utility-app': ['base-app', 'farcaster', 'telegram', 'pwa'],
    'game': ['farcaster', 'telegram', 'pwa'],
    'defi': ['base-app', 'pwa'],
    'nft': ['base-app', 'farcaster'],
    'dao': ['base-app', 'pwa']
  };

  return compatibility[appType] || [];
}

export function validatePlatformSelection(
  appType: AppType, 
  selectedPlatforms: Platform[]
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const compatiblePlatforms = getPlatformCompatibility(appType);

  if (selectedPlatforms.length === 0) {
    errors.push('At least one platform must be selected');
  }

  const invalidPlatforms = selectedPlatforms.filter(p => !compatiblePlatforms.includes(p));
  if (invalidPlatforms.length > 0) {
    errors.push(`${invalidPlatforms.join(', ')} not compatible with ${appType}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function getEstimatedDeployTime(platforms: Platform[]): string {
  const deployTimes = {
    'base-app': 3,
    'farcaster': 2,
    'telegram': 2,
    'pwa': 4
  };

  const maxTime = Math.max(...platforms.map(p => deployTimes[p]));
  const minTime = Math.min(...platforms.map(p => deployTimes[p]));

  if (platforms.length === 1) {
    return `${minTime} min`;
  }

  return `${minTime}-${maxTime} min`;
}

export function getPlatformFeatures(platform: Platform): string[] {
  const features = {
    'base-app': ['OnchainKit Integration', 'Wallet Connect', 'DeFi Ready', 'Mobile Responsive'],
    'farcaster': ['Frame Actions', 'Social Integration', 'Viral Ready', 'Meta Optimized'],
    'telegram': ['Mini App SDK', 'Telegram Auth', 'Payment Ready', 'Instant Access'],
    'pwa': ['Offline Ready', 'Install Prompt', 'Push Notifications', 'TV Compatible']
  };

  return features[platform] || [];
}

// Enhanced prompt suggestions based on category and tags
export function getCategoryAwarePromptSuggestions(
  appType: AppType,
  category?: DBCategory,
  subcategory?: DBSubcategory,
  tags?: DBTag[]
): string[] {
  const basePrompts = APP_TYPE_ENHANCEMENTS[appType]?.categorySpecific;
  const categoryKey = category?.slug || 'utilities';
  
  if (basePrompts && basePrompts[categoryKey as keyof typeof basePrompts]) {
    const categoryPrompts = basePrompts[categoryKey as keyof typeof basePrompts];
    
    // Customize prompts based on tags
    if (tags && tags.length > 0) {
      const tagNames = tags.map(tag => tag.name.toLowerCase());
      return categoryPrompts.map(prompt => {
        // Add tag-specific context to prompts
        const relevantTags = tagNames.slice(0, 2);
        return `${prompt} with ${relevantTags.join(' and ')} integration`;
      });
    }
    
    return categoryPrompts;
  }
  
  // Fallback to basic prompts
  return [
    `A ${category?.name.toLowerCase() || 'modern'} application with intuitive user interface`,
    `An innovative ${appType.replace('-', ' ')} focused on user experience`,
    `A comprehensive ${category?.name.toLowerCase() || 'digital'} solution with modern features`,
    `A user-friendly ${appType.replace('-', ' ')} with responsive design`
  ];
}
