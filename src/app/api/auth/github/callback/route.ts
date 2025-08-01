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
    console.error('GitHub OAuth error:', error, errorDescription);
    
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'github-oauth-error',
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
              type: 'github-oauth-error',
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
      .eq('provider', 'github')
      .single();

    if (stateError || !stateRecord) {
      console.error('Invalid OAuth state:', stateError);
      return new NextResponse(`
        <html>
          <body>
            <script>
              window.opener?.postMessage({
                type: 'github-oauth-error',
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
                type: 'github-oauth-error',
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
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/github/callback`,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error(`Token exchange failed: ${tokenResponse.statusText}`);
    }

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      throw new Error(`Token exchange error: ${tokenData.error_description || tokenData.error}`);
    }

    const { access_token, token_type, scope } = tokenData;

    // Get user information from GitHub
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `${token_type} ${access_token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'App-Store-Creator/1.0'
      },
    });

    if (!userResponse.ok) {
      throw new Error(`Failed to fetch user info: ${userResponse.statusText}`);
    }

    const githubUser = await userResponse.json();

    // Get user's repositories
    const reposResponse = await fetch('https://api.github.com/user/repos?sort=updated&per_page=100', {
      headers: {
        'Authorization': `${token_type} ${access_token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'App-Store-Creator/1.0'
      },
    });

    const repositories = reposResponse.ok ? await reposResponse.json() : [];

    // Store GitHub connection in database
    const { error: connectionError } = await supabase
      .from('github_connections')
      .upsert({
        user_id: stateRecord.user_id,
        github_user_id: githubUser.id,
        username: githubUser.login,
        display_name: githubUser.name,
        avatar_url: githubUser.avatar_url,
        access_token: access_token, // In production, encrypt this
        token_type,
        scope,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    if (connectionError) {
      console.error('Failed to store GitHub connection:', connectionError);
      throw new Error('Failed to save GitHub connection');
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
              type: 'github-oauth-success',
              username: '${githubUser.login}',
              displayName: '${githubUser.name || githubUser.login}',
              avatarUrl: '${githubUser.avatar_url}',
              repositories: ${JSON.stringify(repositories.map((repo: any) => ({
                name: repo.name,
                full_name: repo.full_name,
                url: repo.html_url,
                private: repo.private,
                description: repo.description,
                updated_at: repo.updated_at
              })))}
            }, window.location.origin);
            window.close();
          </script>
          <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>✅ GitHub Connected Successfully!</h2>
            <p>You can close this window.</p>
          </div>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });

  } catch (error) {
    console.error('GitHub OAuth callback error:', error);
    
    return new NextResponse(`
      <html>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'github-oauth-error',
              error: 'callback_error',
              description: '${error instanceof Error ? error.message : 'Unknown error'}'
            }, window.location.origin);
            window.close();
          </script>
          <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>❌ Connection Failed</h2>
            <p>There was an error connecting to GitHub. Please try again.</p>
            <p><small>${error instanceof Error ? error.message : 'Unknown error'}</small></p>
          </div>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}