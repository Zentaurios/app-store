import { createClient } from '@/utils/supabase/server';

export async function GET() {
  try {
    const supabase = createClient();

    // Get tag clusters with their associated tags
    const { data, error } = await supabase
      .from('tag_clusters')
      .select(`
        id,
        name,
        description,
        color,
        icon,
        sort_order,
        tag_cluster_members (
          relevance_score,
          tags (
            id,
            name,
            slug,
            color,
            usage_count,
            is_verified,
            popularity_tier
          )
        )
      `)
      .eq('active', true)
      .order('sort_order');

    if (error) {
      console.error('Tag clusters error:', error);
      throw error;
    }

    return Response.json(data || []);
  } catch (error) {
    console.error('Tag clusters API error:', error);
    return Response.json({ 
      error: 'Failed to fetch clusters',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}