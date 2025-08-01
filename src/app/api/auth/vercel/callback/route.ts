import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  // Handle OAuth errors
  if (error) {
    const errorDescription = searchParams.get('error_description') || 'OAuth authorization failed';
    console.error('Vercel OAuth error:', error, errorDescription);
    
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'vercel-oauth-error',
              error: '${error}',
              description: '${errorDescription}'
            }, window.location.origin);
            window.close();
          </script>
          <p>Authorization failed. You can close this window.</p>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }

  if (!code || !state) {
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'vercel-oauth-error',
              error: 'invalid_request',
              description: 'Missing authorization code or state'
            }, window.location.origin);
            window.close();
          </script>
          <p>Invalid request. You can close this window.</p>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }

  try {
    const supabase = await createClient();

    // Verify state parameter to prevent CSRF attacks
    const { data: stateRecord, error: stateError } = await supabase
      .from('oauth_states')
      .select('*')
      .eq('state', state)
      .eq('provider', 'vercel')
      .single();

    if (stateError || !stateRecord) {
      console.error('Invalid OAuth state:', stateError);
      return new NextResponse(`
        <html>
          <body>
            <script>
              window.opener?.postMessage({
                type: 'vercel-oauth-error',
                error: 'invalid_state',
                description: 'Invalid or expired state parameter'
              }, window.location.origin);
              window.close();
            </script>
            <p>Invalid or expired authorization. You can close this window.</p>
          </body>
        </html>
      `, {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    // Check if state has expired
    if (new Date(stateRecord.expires_at) < new Date()) {
      return new NextResponse(`
        <html>
          <body>
            <script>
              window.opener?.postMessage({
                type: 'vercel-oauth-error',
                error: 'expired_state',
                description: 'Authorization request has expired'
              }, window.location.origin);
              window.close();
            </script>
            <p>Authorization expired. Please try again.</p>
          </body>
        </html>
      `, {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://api.vercel.com/v2/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.VERCEL_CLIENT_ID!,
        client_secret: process.env.VERCEL_CLIENT_SECRET!,
        code,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/vercel/callback`,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error(`Token exchange failed: ${tokenResponse.statusText}`);
    }

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      throw new Error(`Token exchange error: ${tokenData.error_description || tokenData.error}`);
    }

    const { access_token, token_type } = tokenData;

    // Get user information from Vercel
    const userResponse = await fetch('https://api.vercel.com/v2/user', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    });

    if (!userResponse.ok) {
      throw new Error(`Failed to fetch user info: ${userResponse.statusText}`);
    }

    const vercelUser = await userResponse.json();

    // Get user's projects (teams)
    const projectsResponse = await fetch('https://api.vercel.com/v9/projects', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    });

    const projects = projectsResponse.ok ? await projectsResponse.json() : { projects: [] };

    // Store Vercel connection in database
    const { error: connectionError } = await supabase
      .from('vercel_connections')
      .upsert({
        user_id: stateRecord.user_id,
        vercel_user_id: vercelUser.user.id,
        username: vercelUser.user.username,
        email: vercelUser.user.email,
        avatar_url: vercelUser.user.avatar,
        access_token: access_token, // In production, encrypt this
        token_type: token_type || 'Bearer',
        team_id: vercelUser.user.defaultTeamId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    if (connectionError) {
      console.error('Failed to store Vercel connection:', connectionError);
      throw new Error('Failed to save Vercel connection');
    }

    // Clean up the OAuth state
    await supabase
      .from('oauth_states')
      .delete()
      .eq('state', state);

    // Return success response with user data
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'vercel-oauth-success',
              username: '${vercelUser.user.username}',
              email: '${vercelUser.user.email}',
              avatarUrl: '${vercelUser.user.avatar}',
              projects: ${JSON.stringify(projects.projects?.slice(0, 10).map((project: any) => ({
                name: project.name,
                id: project.id,
                url: `https://${project.alias?.[0]?.domain || project.name + '.vercel.app'}`,
                framework: project.framework,
                updatedAt: project.updatedAt
              })) || [])}
            }, window.location.origin);
            window.close();
          </script>
          <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>✅ Vercel Connected Successfully!</h2>
            <p>You can close this window.</p>
          </div>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });

  } catch (error) {
    console.error('Vercel OAuth callback error:', error);
    
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'vercel-oauth-error',
              error: 'callback_error',
              description: '${error instanceof Error ? error.message : 'Unknown error'}'
            }, window.location.origin);
            window.close();
          </script>
          <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>❌ Connection Failed</h2>
            <p>There was an error connecting to Vercel. Please try again.</p>
            <p><small>${error instanceof Error ? error.message : 'Unknown error'}</small></p>
          </div>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}