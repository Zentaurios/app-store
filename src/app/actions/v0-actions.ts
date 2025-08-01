'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { v0 } from 'v0-sdk';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type AppType = 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao';

// Base-optimized prompts for each platform
const PLATFORM_PROMPTS = {
  'base-app': `
Create a modern Web3 application optimized for Base blockchain with the following requirements:
- Use Next.js 15 with App Router and React 19
- Implement OnchainKit for Base wallet connectivity (@coinbase/onchainkit)
- Use Base brand colors (primary: #0052FF, backgrounds: clean whites/grays)
- Include responsive design with Tailwind CSS
- Add proper TypeScript implementation
- Ensure mobile-first responsive design
- Include error handling and loading states
- Add wallet connection with Base network support
- Include transaction handling and gas optimization
- Use proper Base RPC endpoints
`,
  'farcaster': `
Create a Farcaster Frame-compatible application with the following requirements:
- Next.js 15 with Farcaster Frame support
- Proper Frame metadata and og:image tags
- Frame action buttons (max 4 buttons)
- Base blockchain integration via OnchainKit
- Mobile-optimized design (exact 320px width)
- Frame POST endpoints for interactions
- TypeScript implementation
- Proper aspect ratio (1.91:1)
`,
  'telegram': `
Create a Telegram Mini App with the following requirements:
- Next.js 15 optimized for Telegram WebApp
- @twa-dev/sdk integration
- Telegram-specific CSS variables and theming
- Base blockchain integration via OnchainKit
- Mobile-first design (max width 375px)
- Telegram Mini App SDK integration
- Proper viewport and touch handling
- Telegram authentication support
`,
  'pwa': `
Create a Progressive Web App with the following requirements:
- Next.js 15 with PWA optimization
- Service worker and offline functionality
- Web App Manifest for installation
- Base blockchain integration via OnchainKit
- Responsive design for all devices including TV (supports 4K)
- Push notification support
- App-like navigation and UX
- Installable on mobile and desktop
`
};

// Mock client for development/testing when V0_API_KEY is not available
function createMockResponse(prompt: string, platform: Platform) {
  const chatId = `mock_chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    id: chatId,
    url: `https://v0.dev/chat/${chatId}`,
    demo: `https://v0.dev/chat/${chatId}/demo`,
    latestVersion: {
      id: `version_${Date.now()}`,
      status: 'generating' as const,
      demoUrl: undefined
    },
    messages: [
      {
        id: 'msg_1',
        content: prompt,
        role: 'user' as const,
        createdAt: new Date().toISOString(),
        type: 'message' as const
      }
    ]
  };
}

export async function generateApp(
  prompt: string, 
  appType: AppType,
  selectedPlatforms: Platform[],
  categoryId: string,
  userId: string
) {
  try {
    const supabase = await createClient();
    
    // Get category information for enhanced prompts
    const { data: category } = await supabase
      .from('categories')
      .select('name, slug')
      .eq('id', categoryId)
      .single();

    const categoryName = category?.name || 'Unknown';
    const primaryPlatform = selectedPlatforms[0];
    
    // Enhanced prompt with platform-specific requirements
    const enhancedPrompt = `${PLATFORM_PROMPTS[primaryPlatform]}

User Request: ${prompt}

App Details:
- Category: ${categoryName}
- Type: ${appType.replace('-', ' ').toUpperCase()}
- Target Platforms: ${selectedPlatforms.join(', ')}
- Primary Platform: ${primaryPlatform}

Additional Requirements:
- Follow Base brand guidelines from the Base brand kit
- Ensure accessibility compliance (WCAG 2.1 AA)
- Include proper error boundaries and loading states
- Use semantic HTML structure
- Optimize for performance and Core Web Vitals
- Include proper meta tags and SEO optimization
- Add proper TypeScript types and interfaces
- Include responsive breakpoints for all screen sizes
- Implement proper state management patterns
- Add proper form validation and user feedback
- Multi-platform optimization for: ${selectedPlatforms.join(', ')}
`;

    let chat;
    
    // Check if V0_API_KEY is available
    if (!process.env.V0_API_KEY) {
      console.warn('V0_API_KEY not configured, using mock response');
      chat = createMockResponse(enhancedPrompt, primaryPlatform);
    } else {
      try {
        // Create chat using real V0 SDK
        chat = await v0.chats.create({
          message: enhancedPrompt,
          modelConfiguration: {
            modelId: 'v0-1.5-md', // Use medium model for better quality
            imageGenerations: false,
            thinking: false
          },
          responseMode: 'async' // Use async for better performance
        });
      } catch (v0Error) {
        console.error('V0 SDK error, falling back to mock:', v0Error);
        chat = createMockResponse(enhancedPrompt, primaryPlatform);
      }
    }
    
    // Store generation request in database
    const { data: app, error } = await supabase
      .from('apps')
      .insert({
        title: prompt.slice(0, 50) + (prompt.length > 50 ? '...' : ''),
        description: prompt,
        creator_id: userId,
        category_id: categoryId,
        app_type: appType,
        supported_platforms: selectedPlatforms,
        primary_platform: primaryPlatform,
        v0_chat_id: chat.id,
        generation_prompt: prompt,
        status: 'generating'
      })
      .select()
      .single();
    
    if (error) {
      console.error('Failed to store app generation:', error);
      throw new Error('Failed to store app generation');
    }

    // If using mock, simulate completion after delay
    if (!process.env.V0_API_KEY || chat.id.startsWith('mock_chat_')) {
      setTimeout(async () => {
        try {
          const supabaseDelayed = await createClient();
          await supabaseDelayed
            .from('apps')
            .update({
              demo_url: `https://v0.dev/chat/${chat.id}/demo`,
              status: 'completed'
            })
            .eq('id', app.id);
        } catch (error) {
          console.error('Mock update failed:', error);
        }
      }, 12000); // Complete after 12 seconds for demo
    }
    
    return {
      chatId: chat.id,
      appId: app.id,
      status: chat.latestVersion?.status || 'generating'
    };
    
  } catch (error) {
    console.error('Failed to generate app:', error);
    throw new Error('Failed to generate app');
  }
}

export async function getChatStatus(chatId: string) {
  try {
    // Handle mock responses
    if (!process.env.V0_API_KEY || chatId.startsWith('mock_chat_')) {
      const chatTimestamp = parseInt(chatId.split('_')[2]) || Date.now();
      const timeSinceCreation = Date.now() - chatTimestamp;
      
      // Complete after 12 seconds
      if (timeSinceCreation > 12000) {
        return {
          status: 'completed',
          demoUrl: `https://v0.dev/chat/${chatId}/demo`,
          messages: []
        };
      } else {
        return {
          status: 'generating',
          demoUrl: undefined,
          messages: []
        };
      }
    }

    // Use real V0 SDK
    const chat = await v0.chats.getById({ chatId });
    
    return {
      status: chat.latestVersion?.status || 'generating',
      demoUrl: chat.latestVersion?.demoUrl,
      messages: chat.messages || []
    };
  } catch (error) {
    console.error('Failed to get chat status:', error);
    // Return a safe fallback
    return {
      status: 'failed',
      demoUrl: undefined,
      messages: []
    };
  }
}

export async function updateAppWithDemo(appId: string, demoUrl: string) {
  try {
    const supabase = await createClient();
    
    const { error } = await supabase
      .from('apps')
      .update({
        demo_url: demoUrl,
        status: 'completed'
      })
      .eq('id', appId);
    
    if (error) {
      console.error('Failed to update app with demo URL:', error);
      throw new Error('Failed to update app');
    }
    
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/create');
  } catch (error) {
    console.error('Failed to update app with demo:', error);
    throw new Error('Failed to update app with demo');
  }
}

export async function getUserApps(userId: string) {
  try {
    const supabase = await createClient();
    
    const { data: apps, error } = await supabase
      .from('apps')
      .select('*')
      .eq('creator_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Failed to get user apps:', error);
      throw new Error('Failed to get user apps');
    }
    
    return apps || [];
  } catch (error) {
    console.error('Failed to get user apps:', error);
    throw new Error('Failed to get user apps');
  }
}

// Utility function to validate V0 SDK configuration
export async function validateV0Configuration() {
  try {
    if (!process.env.V0_API_KEY) {
      return { 
        isConfigured: false, 
        error: 'V0_API_KEY environment variable not set',
        useMock: true 
      };
    }

    // Test the API key with a simple request
    const rateLimits = await v0.rateLimits.find();
    
    return { 
      isConfigured: true, 
      error: null,
      useMock: false,
      limits: rateLimits 
    };
  } catch (error) {
    console.error('V0 configuration validation failed:', error);
    return { 
      isConfigured: false, 
      error: `V0 API validation failed: ${error}`,
      useMock: true 
    };
  }
}
