import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-service';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const supabase = createServiceRoleClient();
    
    // Use custom auth instead of Supabase auth
    const { user, error: authError } = await getCurrentUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required: ' + (authError || 'No user found') },
        { status: 401 }
      );
    }

    // Get GitHub connection
    const { data: connection, error: connectionError } = await supabase
      .from('github_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json(
        { error: 'GitHub connection required' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { name, description, private: isPrivate = false } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Repository name is required' },
        { status: 400 }
      );
    }

    // Validate repository name
    const nameRegex = /^[a-zA-Z0-9._-]+$/;
    if (!nameRegex.test(name)) {
      return NextResponse.json(
        { error: 'Invalid repository name. Use only letters, numbers, dots, hyphens, and underscores.' },
        { status: 400 }
      );
    }

    // Create repository via GitHub API
    const repoData = {
      name,
      description: description || `Generated app: ${name}`,
      private: Boolean(isPrivate),
      has_issues: true,
      has_projects: true,
      has_wiki: false,
      auto_init: true, // Initialize with README
      gitignore_template: 'Node',
      license_template: 'mit'
    };

    const createResponse = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers: {
        'Authorization': `${connection.token_type} ${connection.access_token}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'App-Store-Creator/1.0'
      },
      body: JSON.stringify(repoData)
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json();
      
      if (createResponse.status === 422 && errorData.errors?.[0]?.message?.includes('already exists')) {
        return NextResponse.json(
          { error: `Repository '${name}' already exists in your account` },
          { status: 409 }
        );
      }
      
      if (createResponse.status === 401) {
        // Token might be expired, remove connection
        await supabase
          .from('github_connections')
          .delete()
          .eq('user_id', user.id);
          
        return NextResponse.json(
          { error: 'GitHub authentication expired. Please reconnect.' },
          { status: 401 }
        );
      }

      console.error('GitHub repo creation failed:', errorData);
      return NextResponse.json(
        { error: errorData.message || 'Failed to create repository' },
        { status: createResponse.status }
      );
    }

    const repository = await createResponse.json();

    // Log the repository creation
    const { error: logError } = await supabase
      .from('deployment_logs')
      .insert({
        user_id: user.id,
        action: 'create_repository',
        provider: 'github',
        details: {
          repository_name: repository.name,
          repository_url: repository.html_url,
          private: repository.private
        },
        status: 'success',
        created_at: new Date().toISOString()
      });

    if (logError) {
      console.error('Failed to log repository creation:', logError);
    }

    // Return repository information
    return NextResponse.json({
      id: repository.id,
      name: repository.name,
      full_name: repository.full_name,
      url: repository.html_url,
      clone_url: repository.clone_url,
      ssh_url: repository.ssh_url,
      git_url: repository.git_url,
      private: repository.private,
      description: repository.description,
      default_branch: repository.default_branch || 'main',
      created_at: repository.created_at,
      owner: {
        login: repository.owner.login,
        avatar_url: repository.owner.avatar_url
      }
    });

  } catch (error) {
    console.error('Repository creation error:', error);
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
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
