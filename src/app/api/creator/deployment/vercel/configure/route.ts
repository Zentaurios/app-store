import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Use custom auth instead of Supabase auth
    const { user, error: authError } = await getCurrentUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required: ' + (authError || 'No user found') },
        { status: 401 }
      );
    }

    // Get Vercel connection
    const { data: vercelConnection, error: vercelError } = await supabase
      .from('vercel_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (vercelError || !vercelConnection) {
      return NextResponse.json(
        { error: 'Vercel connection required' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { 
      name, 
      githubRepo, 
      framework = 'nextjs',
      buildCommand,
      outputDirectory,
      environmentVariables = {},
      customDomain
    } = body;

    if (!name || !githubRepo) {
      return NextResponse.json(
        { error: 'Project name and GitHub repository are required' },
        { status: 400 }
      );
    }

    // Validate project name
    const nameRegex = /^[a-zA-Z0-9-]+$/;
    if (!nameRegex.test(name)) {
      return NextResponse.json(
        { error: 'Invalid project name. Use only letters, numbers, and hyphens.' },
        { status: 400 }
      );
    }

    // Get GitHub connection to verify repo access
    const { data: githubConnection, error: githubError } = await supabase
      .from('github_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (githubError || !githubConnection) {
      return NextResponse.json(
        { error: 'GitHub connection required for repository linking' },
        { status: 400 }
      );
    }

    // Create Vercel project
    const projectData = {
      name,
      gitRepository: {
        type: 'github',
        repo: githubRepo // Format: 'username/repo-name'
      },
      framework,
      ...(buildCommand && { buildCommand }),
      ...(outputDirectory && { outputDirectory }),
      environmentVariables: Object.entries(environmentVariables).map(([key, value]) => ({
        key,
        value: value as string,
        type: 'encrypted'
      }))
    };

    const createResponse = await fetch('https://api.vercel.com/v10/projects', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${vercelConnection.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectData)
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json();
      
      if (createResponse.status === 409) {
        return NextResponse.json(
          { error: `Project '${name}' already exists in your Vercel account` },
          { status: 409 }
        );
      }
      
      if (createResponse.status === 401) {
        // Token might be expired, remove connection
        await supabase
          .from('vercel_connections')
          .delete()
          .eq('user_id', user.id);
          
        return NextResponse.json(
          { error: 'Vercel authentication expired. Please reconnect.' },
          { status: 401 }
        );
      }

      console.error('Vercel project creation failed:', errorData);
      return NextResponse.json(
        { error: errorData.error?.message || 'Failed to create Vercel project' },
        { status: createResponse.status }
      );
    }

    const project = await createResponse.json();

    // Add custom domain if provided
    let domainResult = null;
    if (customDomain) {
      try {
        const domainResponse = await fetch(`https://api.vercel.com/v9/projects/${project.id}/domains`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${vercelConnection.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: customDomain
          })
        });

        if (domainResponse.ok) {
          domainResult = await domainResponse.json();
        } else {
          console.error('Failed to add custom domain:', await domainResponse.json());
        }
      } catch (domainError) {
        console.error('Domain configuration error:', domainError);
      }
    }

    // Log the project creation
    const { error: logError } = await supabase
      .from('deployment_logs')
      .insert({
        user_id: user.id,
        action: 'create_project',
        provider: 'vercel',
        details: {
          project_name: project.name,
          project_id: project.id,
          github_repo: githubRepo,
          framework,
          custom_domain: customDomain
        },
        status: 'success',
        created_at: new Date().toISOString()
      });

    if (logError) {
      console.error('Failed to log project creation:', logError);
    }

    // Return project information
    return NextResponse.json({
      id: project.id,
      name: project.name,
      url: `https://${project.name}.vercel.app`,
      framework: project.framework,
      gitRepository: project.link,
      customDomain: domainResult?.name,
      environmentVariables: Object.keys(environmentVariables),
      created_at: project.createdAt,
      updated_at: project.updatedAt
    });

  } catch (error) {
    console.error('Vercel project configuration error:', error);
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
