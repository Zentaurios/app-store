import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check for required environment variables
    if (!process.env.VERCEL_CLIENT_ID) {
      console.error('VERCEL_CLIENT_ID environment variable not set');
      return NextResponse.json(
        { error: 'Vercel integration not configured' },
        { status: 500 }
      );
    }

    // Generate state parameter for CSRF protection
    const state = crypto.randomUUID();
    
    // Store state in user session or database for verification
    const { error: stateError } = await supabase
      .from('oauth_states')
      .upsert({
        user_id: user.id,
        provider: 'vercel',
        state,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
      });

    if (stateError) {
      console.error('Failed to store OAuth state:', stateError);
      return NextResponse.json(
        { error: 'Failed to initialize OAuth flow' },
        { status: 500 }
      );
    }

    // Vercel OAuth parameters
    const params = new URLSearchParams({
      client_id: process.env.VERCEL_CLIENT_ID,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/vercel/callback`,
      response_type: 'code',
      scope: 'user:read,project:read,deployment:read,deployment:write', // Permissions needed for deployment
      state
    });

    const authUrl = `https://vercel.com/oauth/authorize?${params.toString()}`;

    return NextResponse.json({
      authUrl,
      state
    });

  } catch (error) {
    console.error('Vercel OAuth connect error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle preflight requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}