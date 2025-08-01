import { createServiceRoleClient } from '@/lib/supabase-service';
import { getCurrentUser } from '@/lib/auth';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { user } = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, color } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return Response.json({ error: 'Tag name is required' }, { status: 400 });
    }

    const supabase = createServiceRoleClient();

    // First check if tag already exists
    const { data: existingTag, error: selectError } = await supabase
      .from('tags')
      .select('*')
      .eq('name', name.trim())
      .single();

    if (existingTag) {
      return Response.json(existingTag);
    }

    // Create slug from name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    // Create new tag
    const { data, error } = await supabase
      .from('tags')
      .insert([{
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        color: color || '#6B7280',
        created_by: user.id
      }])
      .select('*')
      .single();

    if (error) {
      console.error('Error creating tag:', error);
      throw error;
    }

    return Response.json(data);
  } catch (error) {
    console.error('Create tag API error:', error);
    return Response.json({ 
      error: 'Failed to create tag',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const limit = parseInt(searchParams.get('limit') || '50');

  try {
    const supabase = createServiceRoleClient();

    let query = supabase
      .from('tags')
      .select('*')
      .order('usage_count', { ascending: false })
      .order('name', { ascending: true })
      .limit(limit);

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching tags:', error);
      throw error;
    }

    return Response.json(data || []);
  } catch (error) {
    console.error('Tags API error:', error);
    return Response.json({ 
      error: 'Failed to fetch tags',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}