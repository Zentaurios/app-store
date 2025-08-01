import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
// NOTE: Commenting out v0 import to test if this is the issue
// import { v0 } from 'v0-sdk';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';
type AppType = 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao';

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

    // Step 3: Initialize Supabase and authenticate
    console.log('🔐 Initializing Supabase client...');
    let supabase;
    let user;
    
    try {
      supabase = await createClient();
      console.log('✅ Supabase client created');
      
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error('❌ Auth error:', authError);
        return NextResponse.json(
          { error: 'Authentication failed: ' + authError.message },
          { status: 401 }
        );
      }
      
      if (!authUser) {
        console.warn('⚠️ No authenticated user found');
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }
      
      user = authUser;
      console.log('✅ User authenticated:', user.id);
    } catch (supabaseError) {
      console.error('❌ Supabase initialization error:', supabaseError);
      return NextResponse.json(
        { error: 'Database connection failed' },
        { status: 500 }
      );
    }

    // Step 4: Get category information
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

    // Skip V0 for now - just return mock response
    console.log('🧪 Using mock mode (V0 SDK removed for testing)...');
    
    try {
      // Create mock app record for testing
      const { data: app, error: appError } = await supabase
        .from('apps')
        .insert({
          title: prompt.slice(0, 50) + (prompt.length > 50 ? '...' : ''),
          description: prompt,
          creator_id: user.id,
          category_id: categoryId,
          app_type: appType,
          supported_platforms: selectedPlatforms,
          primary_platform: selectedPlatforms[0],
          generation_prompt: prompt,
          v0_chat_id: `test_chat_${Date.now()}`,
          status: 'generating'
        })
        .select()
        .single();

      if (appError) {
        console.error('❌ Failed to create test app:', appError);
        return NextResponse.json(
          { error: 'Database error: ' + appError.message },
          { status: 500 }
        );
      }

      console.log('✅ Test app created:', app.id);

      return NextResponse.json({
        chatId: app.v0_chat_id,
        appId: app.id,
        status: 'generating',
        note: 'Test mode - V0 SDK removed for debugging'
      });
    } catch (mockError) {
      console.error('❌ Mock mode error:', mockError);
      return NextResponse.json(
        { error: 'Failed in test mode: ' + mockError.message },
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
