import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-service';
import { v0 } from 'v0-sdk';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type AppType = 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao';

// Enhanced prompts for each app type
const APP_TYPE_ENHANCEMENTS = {
  'web3-dapp': {
    manifest: 'Decentralized Web3 application with blockchain integration and modern UX',
    restrictions: 'Must include wallet connectivity, transaction handling, and security measures',
    requirements: 'OnchainKit integration, Base network support, gas optimization, error boundaries'
  },
  'social-app': {
    manifest: 'Social platform with community interaction and engagement features',
    restrictions: 'Must include user profiles, social sharing, and real-time interactions',
    requirements: 'User authentication, social feeds, notification system, responsive design'
  },
  'utility-app': {
    manifest: 'Helpful tool or productivity application with practical functionality',
    restrictions: 'Must include intuitive UI, efficient workflows, and mobile optimization',
    requirements: 'Clean interface, performance optimization, accessibility compliance'
  },
  'game': {
    manifest: 'Interactive gaming application with engaging gameplay mechanics',
    restrictions: 'Must include score tracking, user progress, and mobile-optimized controls',
    requirements: 'Game state management, touch/keyboard controls, performance optimization'
  },
  'defi': {
    manifest: 'Decentralized finance application with DeFi and Web3 capabilities',
    restrictions: 'Must include wallet integration, transaction handling, and security measures',
    requirements: 'OnchainKit integration, Base network support, DeFi protocols, security best practices'
  },
  'nft': {
    manifest: 'NFT-focused application with marketplace or utility features',
    restrictions: 'Must include NFT display, metadata handling, and marketplace functionality',
    requirements: 'OnchainKit integration, NFT standards support, image optimization'
  },
  'dao': {
    manifest: 'Decentralized autonomous organization tool with governance features',
    restrictions: 'Must include voting mechanisms, proposal systems, and member management',
    requirements: 'OnchainKit integration, governance contracts, proposal interface'
  }
};

// Platform-specific context
const PLATFORM_ENHANCEMENTS = {
  'base-app': {
    context: 'Full Web3 application optimized for Base blockchain',
    requirements: 'MiniKit integration, wallet connectivity, gas optimization',
    constraints: 'Must work with Base network RPC, mobile responsive',
    techStack: 'Next.js 15 with App Router, React 19, TypeScript, Tailwind CSS, MiniKit'
  },
  'farcaster': {
    context: 'Interactive frame for Farcaster social platform',
    requirements: 'Frame metadata, action buttons (max 4), social integration',
    constraints: '1200x630px dimensions, OG meta tags, Frame POST endpoints, 1.91:1 aspect ratio',
    techStack: 'Next.js 15, Farcaster Frame SDK, proper meta tags'
  },
  'telegram': {
    context: 'Mini application for Telegram ecosystem',
    requirements: 'Telegram WebApp SDK, bot integration, mobile-first design',
    constraints: '375px max width, Telegram auth, haptic feedback, Telegram CSS variables',
    techStack: 'Next.js 15, @twa-dev/sdk, Telegram Mini App API'
  },
  'pwa': {
    context: 'Installable progressive web application',
    requirements: 'Service worker, app manifest, offline support',
    constraints: 'Cross-device compatibility, installable, TV support (4K), push notifications',
    techStack: 'Next.js 15, PWA optimization, service worker, web app manifest'
  }
};

function buildEnhancedPrompt(
  userPrompt: string,
  appType: AppType,
  selectedPlatforms: Platform[],
  categoryName: string
): string {
  const appTypeContext = APP_TYPE_ENHANCEMENTS[appType];
  const platformContexts = selectedPlatforms.map(p => PLATFORM_ENHANCEMENTS[p]);
  const primaryPlatform = selectedPlatforms[0];

  return `# ${appTypeContext.manifest}

## USER REQUEST:
${userPrompt}

## APP SPECIFICATION:
- **Category**: ${categoryName}
- **Type**: ${appType.toUpperCase()}
- **Primary Platform**: ${primaryPlatform}
- **Target Platforms**: ${selectedPlatforms.join(', ')}

## TECHNICAL REQUIREMENTS:
- **Framework**: Next.js 15 with App Router and React 19
- **Language**: TypeScript with strict mode
- **Styling**: Tailwind CSS with Base brand colors
- **Primary Platform Tech**: ${PLATFORM_ENHANCEMENTS[primaryPlatform].techStack}

### Platform-Specific Requirements:
${platformContexts.map(p => `- **${p.context}**: ${p.requirements}`).join('\n')}

## DEVELOPMENT CONSTRAINTS:
- **App Type**: ${appTypeContext.restrictions}
- **Platform Constraints**: ${platformContexts.map(p => p.constraints).join(' | ')}
- **Base Network**: Must support Base mainnet (Chain ID: 8453)
- **Mobile First**: Responsive design for all screen sizes
- **Performance**: Core Web Vitals optimized
- **Accessibility**: WCAG 2.1 AA compliance

## IMPLEMENTATION REQUIREMENTS:
${appTypeContext.requirements}

### Essential Features:
- Error boundaries and loading states
- Proper TypeScript types and interfaces
- Semantic HTML structure
- SEO optimization with proper meta tags
- Responsive breakpoints for all devices
- State management patterns
- Form validation and user feedback
- Performance optimization

### Platform Optimizations:
${platformContexts.map((p, i) => `**${selectedPlatforms[i]}**: ${p.requirements}`).join('\n')}

## DESIGN GUIDELINES:
- **Brand**: Follow Base brand kit guidelines
- **Colors**: Primary #0052FF, clean whites/grays for backgrounds
- **Typography**: Modern, readable fonts with proper hierarchy
- **Layout**: Clean, minimal design with intuitive navigation
- **Components**: Reusable, well-structured component architecture

## QUALITY STANDARDS:
- Production-ready code quality
- Comprehensive error handling
- Performance optimized
- Security best practices
- Cross-browser compatibility
- Mobile-first responsive design

Create a fully functional, production-ready application that meets all requirements above and delivers an exceptional user experience across all target platforms.`;
}

export async function POST(request: NextRequest) {
  console.log('🚀 Starting app generation API call...');
  
  try {
    // Step 1: Parse request body
    let body;
    try {
      body = await request.json();
      console.log('📝 Request body parsed:', { 
        hasPrompt: !!body.prompt, 
        appType: body.appType, 
        platformCount: body.selectedPlatforms?.length,
        categoryId: body.categoryId 
      });
    } catch (parseError) {
      console.error('❌ Failed to parse request body:', parseError);
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    const { prompt, appType, selectedPlatforms, categoryId } = body;

    // Step 2: Validate input
    if (!prompt || !appType || !selectedPlatforms || !categoryId) {
      console.warn('⚠️ Missing required fields:', { 
        prompt: !!prompt, 
        appType: !!appType, 
        selectedPlatforms: !!selectedPlatforms, 
        categoryId: !!categoryId 
      });
      return NextResponse.json(
        { error: 'Prompt, appType, selectedPlatforms, and categoryId are required' },
        { status: 400 }
      );
    }

    if (!['web3-dapp', 'social-app', 'utility-app', 'game', 'defi', 'nft', 'dao'].includes(appType)) {
      console.warn('⚠️ Invalid app type:', appType);
      return NextResponse.json(
        { error: 'Invalid app type' },
        { status: 400 }
      );
    }

    if (!Array.isArray(selectedPlatforms) || selectedPlatforms.length === 0) {
      console.warn('⚠️ Invalid platforms:', selectedPlatforms);
      return NextResponse.json(
        { error: 'At least one platform must be selected' },
        { status: 400 }
      );
    }

    const validPlatforms = ['base-app', 'farcaster', 'telegram', 'pwa'];
    if (!selectedPlatforms.every(p => validPlatforms.includes(p))) {
      console.warn('⚠️ Invalid platform in list:', selectedPlatforms);
      return NextResponse.json(
        { error: 'Invalid platform selected' },
        { status: 400 }
      );
    }

    // Step 3: Get authenticated user from middleware headers
    console.log('🔐 Authenticating user with custom auth...');
    const userId = request.headers.get('X-User-ID');
    const userWallet = request.headers.get('X-User-Wallet');
    const isCreator = request.headers.get('X-Is-Creator') === 'true';
    
    if (!userId) {
      console.error('❌ Auth failed: No user ID in headers');
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    if (!isCreator) {
      console.error('❌ Access denied: User is not a creator');
      return NextResponse.json(
        { error: 'Creator access required' },
        { status: 403 }
      );
    }
    
    console.log('✅ User authenticated:', {
      id: userId,
      wallet: userWallet,
      securityLevel: undefined
    });

    // Step 4: Initialize Supabase for database operations (using service role to bypass RLS)
    console.log('🗄️ Initializing database client...');
    let supabase;
    
    try {
      supabase = createServiceRoleClient();
      console.log('✅ Database client created (service role)');
    } catch (supabaseError) {
      console.error('❌ Database initialization error:', supabaseError);
      return NextResponse.json(
        { error: 'Database connection failed' },
        { status: 500 }
      );
    }

    // Step 5: Get category information
    console.log('📂 Fetching category information...');
    let category;
    
    try {
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('name')
        .eq('id', categoryId)
        .single();

      if (categoryError) {
        console.error('❌ Category query error:', categoryError);
        return NextResponse.json(
          { error: 'Category not found: ' + categoryError.message },
          { status: 400 }
        );
      }

      if (!categoryData) {
        console.warn('⚠️ Category not found for ID:', categoryId);
        return NextResponse.json(
          { error: 'Invalid category ID' },
          { status: 400 }
        );
      }

      category = categoryData;
      console.log('✅ Category found:', category.name);
    } catch (categoryFetchError) {
      console.error('❌ Category fetch error:', categoryFetchError);
      return NextResponse.json(
        { error: 'Failed to fetch category information' },
        { status: 500 }
      );
    }

    // Step 6: Build enhanced prompt
    console.log('🤖 Building enhanced prompt...');
    let enhancedPrompt;
    
    try {
      enhancedPrompt = buildEnhancedPrompt(
        prompt,
        appType,
        selectedPlatforms,
        category.name
      );
      console.log('✅ Enhanced prompt built, length:', enhancedPrompt.length);
    } catch (promptError) {
      console.error('❌ Prompt building error:', promptError);
      return NextResponse.json(
        { error: 'Failed to build enhanced prompt' },
        { status: 500 }
      );
    }

    // Step 7: Check V0 API configuration
    const hasV0ApiKey = !!process.env.V0_API_KEY;
    console.log('🔑 V0 API Key configured:', hasV0ApiKey);

    if (!hasV0ApiKey) {
      console.log('🧪 Using mock mode for development...');
      
      try {
        // Create mock app record for development
        const { data: app, error: appError } = await supabase
          .from('apps')
          .insert({
            title: prompt.slice(0, 50) + (prompt.length > 50 ? '...' : ''),
            description: prompt,
            creator_id: userId,
            category_id: categoryId,
            app_type: appType,
            supported_platforms: selectedPlatforms,
            primary_platform: selectedPlatforms[0],
            generation_prompt: prompt,
            v0_chat_id: `mock_chat_${Date.now()}`,
            status: 'generating'
          })
          .select()
          .single();

        if (appError) {
          console.error('❌ Failed to create mock app:', appError);
          return NextResponse.json(
            { error: 'Failed to create app record: ' + appError.message },
            { status: 500 }
          );
        }

        console.log('✅ Mock app created:', app.id);

        // Simulate completion after 12 seconds
        setTimeout(async () => {
          try {
            const supabaseDelayed = createServiceRoleClient();
            await supabaseDelayed
              .from('apps')
              .update({
                demo_url: `https://v0.dev/chat/${app.v0_chat_id}/demo`,
                status: 'completed'
              })
              .eq('id', app.id);
            console.log('🎉 Mock app completed:', app.id);
          } catch (updateError) {
            console.error('❌ Failed to update mock app:', updateError);
          }
        }, 12000);

        return NextResponse.json({
          chatId: app.v0_chat_id,
          appId: app.id,
          status: 'generating'
        });
      } catch (mockError) {
        console.error('❌ Mock mode error:', mockError);
        return NextResponse.json(
          { error: 'Failed in mock mode: ' + (mockError instanceof Error ? mockError.message : String(mockError)) },
          { status: 500 }
        );
      }
    }

    // Step 8: Use V0 API
    console.log('🚀 Creating V0 chat...');
    
    try {
      const chat = await v0.chats.create({
        message: enhancedPrompt,
        modelConfiguration: {
          modelId: 'v0-1.5-md',
          imageGenerations: false,
          thinking: false
        },
        responseMode: 'async'
      });

      console.log('✅ V0 chat created:', chat.id);

      // Store generation request in database
      const { data: app, error: appError } = await supabase
        .from('apps')
        .insert({
          title: prompt.slice(0, 50) + (prompt.length > 50 ? '...' : ''),
          description: prompt,
          creator_id: userId,
          category_id: categoryId,
          app_type: appType,
          supported_platforms: selectedPlatforms,
          primary_platform: selectedPlatforms[0],
          generation_prompt: prompt,
          v0_chat_id: chat.id,
          status: 'generating'
        })
        .select()
        .single();

      if (appError) {
        console.error('❌ Failed to store app generation:', appError);
        return NextResponse.json(
          { error: 'Failed to store app generation: ' + appError.message },
          { status: 500 }
        );
      }

      console.log('✅ App record created:', app.id);

      return NextResponse.json({
        chatId: chat.id,
        appId: app.id,
        status: chat.latestVersion?.status || 'generating'
      });

    } catch (v0Error) {
      console.error('❌ V0 API error:', v0Error);
      return NextResponse.json(
        { error: 'V0 API failed: ' + (typeof v0Error === 'object' && v0Error !== null && 'message' in v0Error ? (v0Error as { message?: string }).message : 'Unknown error') },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('❌ Unexpected error in generation API:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        details: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
