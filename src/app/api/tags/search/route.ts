import { createClient } from '@/utils/supabase/server';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const category = searchParams.get('category');

  try {
    const supabase = createClient();

    // Use the advanced search function from the database
    const { data, error } = await supabase.rpc('search_tags_ranked', {
      search_query: query,
      limit_count: limit,
      offset_count: offset,
      category_context: category
    });

    if (error) {
      console.error('Tag search error:', error);
      throw error;
    }

    return Response.json(data || []);
  } catch (error) {
    console.error('Tag search API error:', error);
    return Response.json({ 
      error: 'Search failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}