import { NextRequest } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { v0 } from 'v0-sdk';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const { chatId } = await params;

  if (!chatId) {
    return new Response('Chat ID is required', { status: 400 });
  }

  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response('Authentication required', { status: 401 });
    }

    // Verify the chat belongs to the user
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('*')
      .eq('v0_chat_id', chatId)
      .eq('creator_id', user.id)
      .single();

    if (appError || !app) {
      return new Response('Chat not found or access denied', { status: 404 });
    }

    // Check if client accepts WebSocket upgrade
    const upgrade = request.headers.get('upgrade');
    if (upgrade !== 'websocket') {
      return new Response('WebSocket upgrade required', { status: 426 });
    }

    // In a full implementation, you would handle WebSocket upgrade here
    // For Next.js API routes, WebSocket support is limited
    // This is a simulation that would need proper WebSocket server setup

    return new Response('WebSocket upgrade not supported in this environment', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain'
      }
    });

  } catch (error) {
    console.error('WebSocket connection error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}

// Alternative polling endpoint for progress updates
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const { chatId } = await params;

  if (!chatId) {
    return new Response(JSON.stringify({ error: 'Chat ID is required' }), { 
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Verify the chat belongs to the user
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('*')
      .eq('v0_chat_id', chatId)
      .eq('creator_id', user.id)
      .single();

    if (appError || !app) {
      return new Response(JSON.stringify({ error: 'Chat not found or access denied' }), { 
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if V0_API_KEY is available
    if (!process.env.V0_API_KEY) {
      // Simulate progress for development
      const mockProgress = {
        status: app.status === 'completed' ? 'completed' : 'generating',
        progress: app.status === 'completed' ? 100 : Math.min(90, Math.floor(Math.random() * 80) + 10),
        stage: app.status === 'completed' ? 'Completed' : 'Generating components',
        message: app.status === 'completed' ? 'Your app is ready!' : 'Creating your app components...',
        timestamp: Date.now(),
        estimatedTimeRemaining: app.status === 'completed' ? 0 : Math.floor(Math.random() * 60) + 30
      };

      if (app.status === 'completed') {
        return new Response(JSON.stringify({
          type: 'complete',
          appId: app.id,
          demoUrl: app.demo_url,
          previewUrl: app.demo_url,
          files: [], // In real implementation, would extract files from v0
          validationResults: [],
          logs: ['Mock generation completed']
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      }

      return new Response(JSON.stringify({
        type: 'progress',
        progress: mockProgress
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    try {
      // Get chat status from v0 SDK
      const chat = await v0.chats.getById({ chatId });
      
      if (!chat) {
        return new Response(JSON.stringify({ error: 'Chat not found' }), { 
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const latestVersion = chat.latestVersion;
      
      if (!latestVersion) {
        return new Response(JSON.stringify({
          type: 'progress',
          progress: {
            status: 'generating',
            progress: 0,
            stage: 'Initializing',
            message: 'Starting generation...',
            timestamp: Date.now(),
            estimatedTimeRemaining: 180
          }
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const status = latestVersion.status;
      
      // Map v0 status to our status format
      let progressData = {
        status: status as any,
        progress: 0,
        stage: 'Processing',
        message: 'Generating your app...',
        timestamp: Date.now(),
        estimatedTimeRemaining: 120
      };

      switch (status) {
        case 'pending':
          progressData = {
            ...progressData,
            progress: 10,
            stage: 'Queued',
            message: 'Your generation request is in the queue...',
            estimatedTimeRemaining: 180
          };
          break;
        case 'generating':
          progressData = {
            ...progressData,
            progress: Math.floor(Math.random() * 60) + 20,
            stage: 'Generating',
            message: 'Creating your app components...',
            estimatedTimeRemaining: Math.floor(Math.random() * 90) + 30
          };
          break;
        case 'completed':
          // Update app status in database
          await supabase
            .from('apps')
            .update({
              status: 'completed',
              demo_url: latestVersion.demoUrl || `https://v0.dev/chat/${chatId}/demo`,
              updated_at: new Date().toISOString()
            })
            .eq('id', app.id);

          // Get files from v0 (in real implementation)
          const files: any[] = []; // Would extract actual files from v0 response
          
          return new Response(JSON.stringify({
            type: 'complete',
            appId: app.id,
            demoUrl: latestVersion.demoUrl || `https://v0.dev/chat/${chatId}/demo`,
            previewUrl: latestVersion.demoUrl || `https://v0.dev/chat/${chatId}/demo`,
            files,
            validationResults: [],
            logs: [`Generation completed at ${new Date().toISOString()}`]
          }), {
            headers: { 'Content-Type': 'application/json' }
          });
        case 'failed':
          await supabase
            .from('apps')
            .update({
              status: 'failed',
              updated_at: new Date().toISOString()
            })
            .eq('id', app.id);

          return new Response(JSON.stringify({
            type: 'error',
            error: 'Generation failed. Please try again.'
          }), {
            headers: { 'Content-Type': 'application/json' }
          });
        default:
          progressData.progress = 50;
          break;
      }

      return new Response(JSON.stringify({
        type: 'progress',
        progress: progressData
      }), {
        headers: { 'Content-Type': 'application/json' }
      });

    } catch (v0Error) {
      console.error('V0 API error:', v0Error);
      
      // Fall back to database status
      return new Response(JSON.stringify({
        type: 'progress',
        progress: {
          status: app.status,
          progress: app.status === 'completed' ? 100 : 45,
          stage: app.status === 'completed' ? 'Completed' : 'Processing',
          message: app.status === 'completed' ? 'Your app is ready!' : 'Processing your request...',
          timestamp: Date.now(),
          estimatedTimeRemaining: app.status === 'completed' ? 0 : 60
        }
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Progress check error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}