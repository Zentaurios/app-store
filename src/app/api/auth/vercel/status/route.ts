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

    // Check for existing Vercel connection
    const { data: connection, error: connectionError } = await supabase
      .from('vercel_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json({
        connected: false,
        username: null,
        projects: []
      });
    }

    // Verify the access token is still valid by making a test API call
    try {
      const testResponse = await fetch('https://api.vercel.com/v2/user', {
        headers: {
          'Authorization': `Bearer ${connection.access_token}`,
        },
      });

      if (!testResponse.ok) {
        // Token is invalid, remove the connection
        await supabase
          .from('vercel_connections')
          .delete()
          .eq('user_id', user.id);

        return NextResponse.json({
          connected: false,
          username: null,
          projects: [],
          error: 'Vercel token expired'
        });
      }

      // Get fresh projects list
      const projectsResponse = await fetch('https://api.vercel.com/v9/projects', {
        headers: {
          'Authorization': `Bearer ${connection.access_token}`,
        },
      });

      const projectsData = projectsResponse.ok ? await projectsResponse.json() : { projects: [] };

      return NextResponse.json({
        connected: true,
        username: connection.username,
        email: connection.email,
        avatarUrl: connection.avatar_url,
        teamId: connection.team_id,
        projects: projectsData.projects?.slice(0, 20).map((project: any) => ({
          name: project.name,
          id: project.id,
          url: `https://${project.alias?.[0]?.domain || project.name + '.vercel.app'}`,
          framework: project.framework,
          updatedAt: project.updatedAt,
          createdAt: project.createdAt
        })) || []
      });

    } catch (apiError) {
      console.error('Vercel API error:', apiError);
      
      // If API call fails, still return connection info but mark as potentially invalid
      return NextResponse.json({
        connected: true,
        username: connection.username,
        email: connection.email,
        avatarUrl: connection.avatar_url,
        teamId: connection.team_id,
        projects: [],
        warning: 'Unable to verify Vercel connection'
      });
    }

  } catch (error) {
    console.error('Vercel status check error:', error);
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