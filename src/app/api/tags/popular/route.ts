import { createClient } from '@/utils/supabase/server';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');

  try {
    const supabase = createClient();

    // Get popular tags from the materialized view
    const { data, error } = await supabase
      .from('popular_tags_cache')
      .select(`
        id,
        name,
        slug,
        description,
        color,
        usage_count,
        is_verified,
        popularity_tier,
        recent_usage,
        associated_categories
      `)
      .limit(limit);

    if (error) {
      console.error('Popular tags error:', error);
      throw error;
    }

    return Response.json(data || []);
  } catch (error) {
    console.error('Popular tags API error:', error);
    return Response.json({ 
      error: 'Failed to fetch popular tags',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}