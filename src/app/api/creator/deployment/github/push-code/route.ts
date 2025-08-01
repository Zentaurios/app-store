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
    const { repoName, files, commitMessage = 'Initial app deployment' } = body;

    if (!repoName) {
      return NextResponse.json(
        { error: 'Repository name is required' },
        { status: 400 }
      );
    }

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: 'Files array is required' },
        { status: 400 }
      );
    }

    // Validate file structure
    for (const file of files) {
      if (!file.path || !file.content) {
        return NextResponse.json(
          { error: 'Each file must have path and content properties' },
          { status: 400 }
        );
      }
    }

    const authHeader = `${connection.token_type} ${connection.access_token}`;
    const headers = {
      'Authorization': authHeader,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'User-Agent': 'App-Store-Creator/1.0'
    };

    // Get repository information
    const repoResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}`, {
      headers
    });

    if (!repoResponse.ok) {
      if (repoResponse.status === 404) {
        return NextResponse.json(
          { error: `Repository '${repoName}' not found` },
          { status: 404 }
        );
      }
      
      if (repoResponse.status === 401) {
        await supabase
          .from('github_connections')
          .delete()
          .eq('user_id', user.id);
          
        return NextResponse.json(
          { error: 'GitHub authentication expired. Please reconnect.' },
          { status: 401 }
        );
      }

      const errorData = await repoResponse.json();
      return NextResponse.json(
        { error: errorData.message || 'Failed to access repository' },
        { status: repoResponse.status }
      );
    }

    const repository = await repoResponse.json();
    const defaultBranch = repository.default_branch || 'main';

    try {
      // Get the latest commit SHA from the default branch
      const branchResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}/git/refs/heads/${defaultBranch}`, {
        headers
      });

      let baseTreeSha: string;
      let parentCommitSha: string | undefined;

      if (branchResponse.ok) {
        const branchData = await branchResponse.json();
        parentCommitSha = branchData.object.sha;

        // Get the commit to find the tree SHA
        const commitResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}/git/commits/${parentCommitSha}`, {
          headers
        });

        if (commitResponse.ok) {
          const commitData = await commitResponse.json();
          baseTreeSha = commitData.tree.sha;
        } else {
          // If we can't get the commit, create a new tree from scratch
          baseTreeSha = '';
        }
      } else {
        // Branch doesn't exist, we'll create it
        baseTreeSha = '';
      }

      // Create tree objects for all files
      const treeItems = files.map(file => ({
        path: file.path,
        mode: '100644', // Regular file
        type: 'blob',
        content: file.content
      }));

      // Create the tree
      const treeResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}/git/trees`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tree: treeItems,
          base_tree: baseTreeSha || undefined
        })
      });

      if (!treeResponse.ok) {
        const treeError = await treeResponse.json();
        console.error('Tree creation failed:', treeError);
        return NextResponse.json(
          { error: 'Failed to create file tree' },
          { status: 500 }
        );
      }

      const treeData = await treeResponse.json();

      // Create the commit
      const commitData: any = {
        message: commitMessage,
        tree: treeData.sha
      };

      if (parentCommitSha) {
        commitData.parents = [parentCommitSha];
      }

      const commitResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}/git/commits`, {
        method: 'POST',
        headers,
        body: JSON.stringify(commitData)
      });

      if (!commitResponse.ok) {
        const commitError = await commitResponse.json();
        console.error('Commit creation failed:', commitError);
        return NextResponse.json(
          { error: 'Failed to create commit' },
          { status: 500 }
        );
      }

      const newCommit = await commitResponse.json();

      // Update the branch reference
      const updateRefResponse = await fetch(`https://api.github.com/repos/${connection.username}/${repoName}/git/refs/heads/${defaultBranch}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          sha: newCommit.sha
        })
      });

      if (!updateRefResponse.ok) {
        const updateError = await updateRefResponse.json();
        console.error('Branch update failed:', updateError);
        return NextResponse.json(
          { error: 'Failed to update branch' },
          { status: 500 }
        );
      }

      // Log the successful deployment
      const { error: logError } = await supabase
        .from('deployment_logs')
        .insert({
          user_id: user.id,
          action: 'push_code',
          provider: 'github',
          details: {
            repository_name: repoName,
            commit_sha: newCommit.sha,
            files_count: files.length,
            commit_message: commitMessage
          },
          status: 'success',
          created_at: new Date().toISOString()
        });

      if (logError) {
        console.error('Failed to log code push:', logError);
      }

      return NextResponse.json({
        success: true,
        commit: {
          sha: newCommit.sha,
          message: commitMessage,
          url: newCommit.html_url
        },
        repository: {
          name: repoName,
          url: repository.html_url,
          branch: defaultBranch
        },
        filesUploaded: files.length
      });

    } catch (gitError) {
      console.error('Git operations failed:', gitError);
      
      // Log the failed deployment
      await supabase
        .from('deployment_logs')
        .insert({
          user_id: user.id,
          action: 'push_code',
          provider: 'github',
          details: {
            repository_name: repoName,
            error: gitError instanceof Error ? gitError.message : 'Unknown error'
          },
          status: 'failed',
          created_at: new Date().toISOString()
        });

      return NextResponse.json(
        { error: 'Failed to push code to repository' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Code push error:', error);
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
