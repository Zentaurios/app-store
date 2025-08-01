import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-service';
import { v0 } from 'v0-sdk';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    console.log('🔍 Chat status API called...');
    
    // Get validated user info from middleware headers
    const userId = request.headers.get('X-User-ID');
    const userWallet = request.headers.get('X-User-Wallet');
    const isCreator = request.headers.get('X-Is-Creator') === 'true';
    
    if (!userId) {
      console.error('❌ Chat status auth failed: No user ID in headers');
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    if (!isCreator) {
      console.error('❌ Chat status access denied: User is not a creator');
      return NextResponse.json(
        { error: 'Creator access required' },
        { status: 403 }
      );
    }

    console.log('✅ Chat status user authenticated:', {
      id: userId,
      wallet: userWallet,
      isCreator
    });

    const { chatId } = await params;

    if (!chatId) {
      console.warn('⚠️ No chat ID provided');
      return NextResponse.json(
        { error: 'Chat ID is required' },
        { status: 400 }
      );
    }

    console.log('🔍 Looking up chat:', chatId);

    // Create Supabase client for database operations (using service role to bypass RLS)
    const supabase = createServiceRoleClient();

    // Verify the user owns this chat
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('id, creator_id, status, demo_url')
      .eq('v0_chat_id', chatId)
      .eq('creator_id', userId) // Use header user ID
      .single();

    if (appError || !app) {
      console.error('❌ App lookup failed:', appError || 'App not found');
      return NextResponse.json(
        { error: 'Chat not found or access denied' },
        { status: 404 }
      );
    }

    console.log('✅ App found:', {
      id: app.id,
      status: app.status,
      hasDemo: !!app.demo_url
    });

    // If using mock (no V0_API_KEY), handle mock responses
    if (!process.env.V0_API_KEY) {
      console.log('🧪 Using mock mode for chat status...');
      
      // Check if this is a mock chat ID
      if (chatId.startsWith('mock_chat_') || chatId.startsWith('test_chat_')) {
        const chatTimestamp = parseInt(chatId.split('_')[2]);
        const timeSinceCreation = Date.now() - chatTimestamp;
        
        // Complete after 12 seconds
        if (timeSinceCreation > 12000) {
          console.log('🎉 Mock chat completed');
          
          // Update database if not already completed
          if (app.status !== 'completed') {
            const mockDemoUrl = `https://v0.dev/chat/${chatId}/demo`;
            await supabase
              .from('apps')
              .update({
                demo_url: mockDemoUrl,
                status: 'completed'
              })
              .eq('id', app.id);
              
            return NextResponse.json({
            status: 'completed',
            demoUrl: mockDemoUrl,
              appId: app.id,
            chatId: chatId
          });
          }
          
          return NextResponse.json({
            status: 'completed',
            demoUrl: app.demo_url,
            appId: app.id,
            chatId: chatId
          });
        } else {
          console.log('🔄 Mock chat still generating...');
          return NextResponse.json({
            status: 'generating',
            appId: app.id,
            chatId: chatId
          });
        }
      }
    }

    try {
      console.log('🚀 Fetching status from V0 API...');
      
      // Get chat status from v0 API
      const chat = await v0.chats.getById({ chatId });
      
      const status = chat.latestVersion?.status || 'generating';
      let demoUrl = chat.latestVersion?.demoUrl;
      
      console.log('✅ V0 status received:', { 
        status, 
        hasDemo: !!demoUrl,
        chatId: chat.id 
      });

      // If status is completed but no demo URL, construct one
      if (status === 'completed' && !demoUrl) {
        demoUrl = `https://v0.dev/chat/${chatId}`;
        console.log('📝 Constructed demo URL:', demoUrl);
      }

      // Update database if status changed or we have a demo URL
      const shouldUpdate = (
        (status === 'completed' && app.status !== 'completed') ||
        (demoUrl && !app.demo_url)
      );

      if (shouldUpdate) {
        console.log('📝 Updating app status in database...');
        
        const updateData: any = {};
        
        if (status === 'completed') {
          updateData.status = 'completed';
        }
        
        if (demoUrl) {
          updateData.demo_url = demoUrl;
        }
        
        const { error: updateError } = await supabase
          .from('apps')
          .update(updateData)
          .eq('id', app.id);

        if (updateError) {
          console.error('❌ Failed to update app:', updateError);
        } else {
          console.log('✅ App updated successfully:', updateData);
          // Update local app object for return
          Object.assign(app, updateData);
        }
      }

      return NextResponse.json({
        status: status,
        demoUrl: demoUrl || app.demo_url,
        messages: chat.messages?.length || 0,
        appId: app.id,
        chatId: chatId
      });

    } catch (v0Error) {
      console.error('❌ V0 API error:', v0Error);
      
      // Fallback to database status if V0 API fails
      console.log('🔄 Falling back to database status...');
      return NextResponse.json({
        status: app.status,
        demoUrl: app.demo_url,
        appId: app.id,
        chatId: chatId,
        error: 'Unable to fetch latest status from V0'
      });
    }

  } catch (error) {
    console.error('❌ Chat status API error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
