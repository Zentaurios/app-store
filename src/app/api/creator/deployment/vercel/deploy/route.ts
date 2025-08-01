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
      projectId,
      target = 'production', // staging or production
      gitSource // Optional: specific git reference
    } = body;

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Create deployment
    const deploymentData: any = {
      name: projectId, // Will use project's linked repository
      target
    };

    // Add git source if specified
    if (gitSource) {
      deploymentData.gitSource = gitSource;
    }

    const deployResponse = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${vercelConnection.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(deploymentData)
    });

    if (!deployResponse.ok) {
      const errorData = await deployResponse.json();
      
      if (deployResponse.status === 401) {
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

      if (deployResponse.status === 404) {
        return NextResponse.json(
          { error: 'Project not found. Please check the project ID.' },
          { status: 404 }
        );
      }

      console.error('Vercel deployment failed:', errorData);
      return NextResponse.json(
        { error: errorData.error?.message || 'Failed to create deployment' },
        { status: deployResponse.status }
      );
    }

    const deployment = await deployResponse.json();

    // Get project details for additional info
    let projectInfo = null;
    try {
      const projectResponse = await fetch(`https://api.vercel.com/v9/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${vercelConnection.access_token}`,
        }
      });

      if (projectResponse.ok) {
        projectInfo = await projectResponse.json();
      }
    } catch (projectError) {
      console.error('Failed to fetch project info:', projectError);
    }

    // Record deployment in database
    const { error: deploymentError } = await supabase
      .from('app_deployments')
      .insert({
        user_id: user.id,
        app_id: null, // Will be linked when app is saved
        platform: 'vercel',
        deployment_url: deployment.url,
        deployment_status: 'pending',
        deployment_provider: 'vercel',
        deployment_config: {
          deployment_id: deployment.uid,
          project_id: projectId,
          target,
          git_source: gitSource
        },
        vercel_project_id: projectId,
        created_at: new Date().toISOString(),
        last_updated: new Date().toISOString()
      });

    if (deploymentError) {
      console.error('Failed to record deployment:', deploymentError);
    }

    // Log the deployment
    const { error: logError } = await supabase
      .from('deployment_logs')
      .insert({
        user_id: user.id,
        action: 'create_deployment',
        provider: 'vercel',
        details: {
          deployment_id: deployment.uid,
          project_id: projectId,
          deployment_url: deployment.url,
          target,
          git_source: gitSource
        },
        status: 'pending',
        created_at: new Date().toISOString()
      });

    if (logError) {
      console.error('Failed to log deployment:', logError);
    }

    // Return deployment information
    return NextResponse.json({
      id: deployment.uid,
      url: deployment.url,
      inspectorUrl: deployment.inspectorUrl,
      projectId,
      projectName: projectInfo?.name,
      target,
      state: deployment.readyState || 'BUILDING',
      created_at: deployment.createdAt,
      ready: deployment.ready,
      alias: deployment.alias || [],
      gitSource: deployment.gitSource
    });

  } catch (error) {
    console.error('Vercel deployment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get deployment status
export async function GET(request: NextRequest) {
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

    const url = new URL(request.url);
    const deploymentId = url.searchParams.get('deploymentId');

    if (!deploymentId) {
      return NextResponse.json(
        { error: 'Deployment ID is required' },
        { status: 400 }
      );
    }

    // Get deployment status from Vercel
    const statusResponse = await fetch(`https://api.vercel.com/v13/deployments/${deploymentId}`, {
      headers: {
        'Authorization': `Bearer ${vercelConnection.access_token}`,
      }
    });

    if (!statusResponse.ok) {
      const errorData = await statusResponse.json();
      return NextResponse.json(
        { error: errorData.error?.message || 'Failed to get deployment status' },
        { status: statusResponse.status }
      );
    }

    const deployment = await statusResponse.json();

    // Update deployment status in database
    await supabase
      .from('app_deployments')
      .update({
        deployment_status: deployment.readyState?.toLowerCase() || 'unknown',
        last_updated: new Date().toISOString(),
        ...(deployment.readyState === 'READY' && { deployed_at: new Date().toISOString() })
      })
      .eq('deployment_config->>deployment_id', deploymentId);

    return NextResponse.json({
      id: deployment.uid,
      url: deployment.url,
      state: deployment.readyState,
      ready: deployment.ready,
      created_at: deployment.createdAt,
      building_at: deployment.buildingAt,
      ready_at: deployment.readyAt,
      alias: deployment.alias || []
    });

  } catch (error) {
    console.error('Deployment status check error:', error);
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
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
