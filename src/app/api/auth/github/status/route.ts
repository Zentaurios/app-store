import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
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

    // Check for existing GitHub connection
    const { data: connection, error: connectionError } = await supabase
      .from('github_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json({
        connected: false,
        username: null,
        repositories: []
      });
    }

    // Verify the access token is still valid by making a test API call
    try {
      const testResponse = await fetch('https://api.github.com/user', {
        headers: {
          'Authorization': `${connection.token_type} ${connection.access_token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'App-Store-Creator/1.0'
        },
      });

      if (!testResponse.ok) {
        // Token is invalid, remove the connection
        await supabase
          .from('github_connections')
          .delete()
          .eq('user_id', user.id);

        return NextResponse.json({
          connected: false,
          username: null,
          repositories: [],
          error: 'GitHub token expired'
        });
      }

      // Get fresh repository list
      const reposResponse = await fetch('https://api.github.com/user/repos?sort=updated&per_page=100', {
        headers: {
          'Authorization': `${connection.token_type} ${connection.access_token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'App-Store-Creator/1.0'
        },
      });

      const repositories = reposResponse.ok ? await reposResponse.json() : [];

      return NextResponse.json({
        connected: true,
        username: connection.username,
        displayName: connection.display_name,
        avatarUrl: connection.avatar_url,
        repositories: repositories.map((repo: any) => ({
          name: repo.name,
          full_name: repo.full_name,
          url: repo.html_url,
          private: repo.private,
          description: repo.description,
          updated_at: repo.updated_at
        }))
      });

    } catch (apiError) {
      console.error('GitHub API error:', apiError);
      
      // If API call fails, still return connection info but mark as potentially invalid
      return NextResponse.json({
        connected: true,
        username: connection.username,
        displayName: connection.display_name,
        avatarUrl: connection.avatar_url,
        repositories: [],
        warning: 'Unable to verify GitHub connection'
      });
    }

  } catch (error) {
    console.error('GitHub status check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}