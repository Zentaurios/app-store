import { createClient } from '@/utils/supabase/client';
import type { 
  Category, 
  Subcategory, 
  Tag, 
  AppTag,
  CategoryHierarchy,
  CategorySelection,
  AppCreationData, 
  AppAnalytics 
} from '../_types/create-app-types';

const supabase = createClient();

// ===========================================
// CATEGORY MANAGEMENT
// ===========================================

// Get all active categories
export async function getCategories(): Promise<Category[]> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching categories:', error);
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getCategories:', error);
    throw error;
  }
}

// Get category by ID
export async function getCategoryById(id: string): Promise<Category | null> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .eq('active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching category:', error);
      throw new Error(`Failed to fetch category: ${error.message}`);
    }

    return data || null;
  } catch (error) {
    console.error('Database error in getCategoryById:', error);
    throw error;
  }
}

// Get category by slug
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching category by slug:', error);
      throw new Error(`Failed to fetch category: ${error.message}`);
    }

    return data || null;
  } catch (error) {
    console.error('Database error in getCategoryBySlug:', error);
    throw error;
  }
}

// ===========================================
// SUBCATEGORY MANAGEMENT
// ===========================================

// Get subcategories for a category
export async function getSubcategoriesByCategory(categoryId: string): Promise<Subcategory[]> {
  try {
    const { data, error } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', categoryId)
      .eq('active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching subcategories:', error);
      throw new Error(`Failed to fetch subcategories: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getSubcategoriesByCategory:', error);
    throw error;
  }
}

// Get subcategory by ID
export async function getSubcategoryById(id: string): Promise<Subcategory | null> {
  try {
    const { data, error } = await supabase
      .from('subcategories')
      .select('*')
      .eq('id', id)
      .eq('active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching subcategory:', error);
      throw new Error(`Failed to fetch subcategory: ${error.message}`);
    }

    return data || null;
  } catch (error) {
    console.error('Database error in getSubcategoryById:', error);
    throw error;
  }
}

// ===========================================
// TAG MANAGEMENT
// ===========================================

// Get all tags with optional search
export async function getTags(search?: string, limit: number = 50): Promise<Tag[]> {
  try {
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
      throw new Error(`Failed to fetch tags: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getTags:', error);
    throw error;
  }
}

// Get popular/verified tags
export async function getPopularTags(limit: number = 20): Promise<Tag[]> {
  try {
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .gt('usage_count', 0)
      .order('usage_count', { ascending: false })
      .order('name', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error fetching popular tags:', error);
      throw new Error(`Failed to fetch popular tags: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getPopularTags:', error);
    throw error;
  }
}

// Create or get existing tag
export async function createOrGetTag(name: string, userId: string, color?: string): Promise<Tag> {
  try {
    // First try to get existing tag
    const { data: existingTag, error: selectError } = await supabase
      .from('tags')
      .select('*')
      .eq('name', name.trim())
      .single();

    if (existingTag) {
      return existingTag;
    }

    // Create new tag if not found
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { data, error } = await supabase
      .from('tags')
      .insert([{
        name: name.trim(),
        slug,
        color: color || '#6B7280',
        created_by: userId
      }])
      .select('*')
      .single();

    if (error) {
      console.error('Error creating tag:', error);
      throw new Error(`Failed to create tag: ${error.message}`);
    }

    return data;
  } catch (error) {
    console.error('Database error in createOrGetTag:', error);
    throw error;
  }
}

// Get tags for an app
export async function getAppTags(appId: string): Promise<Tag[]> {
  try {
    const { data, error } = await supabase
      .from('app_tags')
      .select(`
        tags (
          id,
          name,
          slug,
          description,
          color,
          usage_count,
          is_verified
        )
      `)
      .eq('app_id', appId);

    if (error) {
      console.error('Error fetching app tags:', error);
      throw new Error(`Failed to fetch app tags: ${error.message}`);
    }

    return data?.map(item => item.tags).filter(Boolean) || [];
  } catch (error) {
    console.error('Database error in getAppTags:', error);
    throw error;
  }
}

// ===========================================
// CATEGORY HIERARCHY
// ===========================================

// Get complete category hierarchy
export async function getCategoryHierarchy(): Promise<CategoryHierarchy[]> {
  try {
    const { data, error } = await supabase
      .from('category_hierarchy')
      .select('*');

    if (error) {
      console.error('Error fetching category hierarchy:', error);
      throw new Error(`Failed to fetch category hierarchy: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getCategoryHierarchy:', error);
    throw error;
  }
}

// ===========================================
// LEGACY SUPPORT FUNCTIONS (for backward compatibility)
// ===========================================

// Convert new Category to legacy format for existing components
export function categoryToLegacyDisplay(category: Category) {
  return {
    value: category.slug as any,
    name: category.name,
    description: category.description || '',
    icon: category.icon,
    color: category.color,
    featured: category.app_count > 10 // Consider popular categories as "featured"
  };
}

// Get all categories as legacy display format
export async function getAllCategoryDisplays() {
  const categories = await getCategories();
  return categories.map(categoryToLegacyDisplay);
}

// Get category display by slug (legacy support)
export async function getCategoryDisplay(slug: string) {
  const category = await getCategoryBySlug(slug);
  return category ? categoryToLegacyDisplay(category) : null;
}

// ===========================================
// APP MANAGEMENT
// ===========================================

// Create app with category, subcategory, and tags
export async function createApp(appData: AppCreationData): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .insert([{
        title: appData.title,
        description: appData.description,
        creator_id: appData.creator_id,
        category_id: appData.category_id,
        subcategory_id: appData.subcategory_id,
        app_type: appData.app_type,
        supported_platforms: appData.supported_platforms,
        primary_platform: appData.primary_platform,
        generation_prompt: appData.generation_prompt,
        v0_chat_id: appData.v0_chat_id,
        status: appData.status || 'draft',
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select('id')
      .single();

    if (error) {
      console.error('Error creating app:', error);
      throw new Error(`Failed to create app: ${error.message}`);
    }

    const appId = data.id;

    // Add tags if provided
    if (appData.tags && appData.tags.length > 0) {
      await addTagsToApp(appId, appData.tags, appData.creator_id);
    }

    return appId;
  } catch (error) {
    console.error('Database error in createApp:', error);
    throw error;
  }
}

// Add tags to an app
export async function addTagsToApp(appId: string, tagIds: string[], userId: string): Promise<void> {
  try {
    const appTags = tagIds.map(tagId => ({
      app_id: appId,
      tag_id: tagId,
      created_by: userId
    }));

    const { error } = await supabase
      .from('app_tags')
      .insert(appTags);

    if (error) {
      console.error('Error adding tags to app:', error);
      throw new Error(`Failed to add tags to app: ${error.message}`);
    }
  } catch (error) {
    console.error('Database error in addTagsToApp:', error);
    throw error;
  }
}

// Remove tags from an app
export async function removeTagsFromApp(appId: string, tagIds: string[]): Promise<void> {
  try {
    const { error } = await supabase
      .from('app_tags')
      .delete()
      .eq('app_id', appId)
      .in('tag_id', tagIds);

    if (error) {
      console.error('Error removing tags from app:', error);
      throw new Error(`Failed to remove tags from app: ${error.message}`);
    }
  } catch (error) {
    console.error('Database error in removeTagsFromApp:', error);
    throw error;
  }
}

// Update app tags (replace all tags)
export async function updateAppTags(appId: string, tagIds: string[], userId: string): Promise<void> {
  try {
    // Remove all existing tags
    await supabase
      .from('app_tags')
      .delete()
      .eq('app_id', appId);

    // Add new tags
    if (tagIds.length > 0) {
      await addTagsToApp(appId, tagIds, userId);
    }
  } catch (error) {
    console.error('Database error in updateAppTags:', error);
    throw error;
  }
}

export async function updateApp(appId: string, updates: Partial<AppCreationData>): Promise<void> {
  try {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('apps')
      .update(updateData)
      .eq('id', appId);

    if (error) {
      console.error('Error updating app:', error);
      throw new Error(`Failed to update app: ${error.message}`);
    }
  } catch (error) {
    console.error('Database error in updateApp:', error);
    throw error;
  }
}

export async function getAppById(appId: string): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select('*')
      .eq('id', appId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching app:', error);
      throw new Error(`Failed to fetch app: ${error.message}`);
    }

    return data || null;
  } catch (error) {
    console.error('Database error in getAppById:', error);
    throw error;
  }
}

export async function getAppsByCategory(categoryId: string, limit: number = 20): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select(`
        *,
        categories:category_id (
          id,
          name,
          slug,
          icon,
          color
        ),
        subcategories:subcategory_id (
          id,
          name,
          slug
        )
      `)
      .eq('category_id', categoryId)
      .eq('active', true)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching apps by category:', error);
      throw new Error(`Failed to fetch apps by category: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getAppsByCategory:', error);
    throw error;
  }
}

// Get apps by subcategory
export async function getAppsBySubcategory(subcategoryId: string, limit: number = 20): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select(`
        *,
        categories:category_id (
          id,
          name,
          slug,
          icon,
          color
        ),
        subcategories:subcategory_id (
          id,
          name,
          slug
        )
      `)
      .eq('subcategory_id', subcategoryId)
      .eq('active', true)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching apps by subcategory:', error);
      throw new Error(`Failed to fetch apps by subcategory: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getAppsBySubcategory:', error);
    throw error;
  }
}

// Get apps by tag
export async function getAppsByTag(tagId: string, limit: number = 20): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('app_tags')
      .select(`
        apps (
          *,
          categories:category_id (
            id,
            name,
            slug,
            icon,
            color
          ),
          subcategories:subcategory_id (
            id,
            name,
            slug
          )
        )
      `)
      .eq('tag_id', tagId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching apps by tag:', error);
      throw new Error(`Failed to fetch apps by tag: ${error.message}`);
    }

    // Filter out inactive/incomplete apps and flatten the result
    return data
      ?.map(item => item.apps)
      .filter(app => app && app.active && app.status === 'completed') || [];
  } catch (error) {
    console.error('Database error in getAppsByTag:', error);
    throw error;
  }
}

// Advanced search with category, subcategory, and tags
export async function searchAppsAdvanced({
  query,
  categoryId,
  subcategoryId,
  tagIds,
  platforms,
  limit = 20
}: {
  query?: string;
  categoryId?: string;
  subcategoryId?: string;
  tagIds?: string[];
  platforms?: string[];
  limit?: number;
}): Promise<any[]> {
  try {
    let baseQuery = supabase
      .from('apps')
      .select(`
        *,
        categories:category_id (
          id,
          name,
          slug,
          icon,
          color
        ),
        subcategories:subcategory_id (
          id,
          name,
          slug
        )
      `)
      .eq('active', true)
      .eq('status', 'completed');

    // Apply filters
    if (query) {
      baseQuery = baseQuery.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
    }

    if (categoryId) {
      baseQuery = baseQuery.eq('category_id', categoryId);
    }

    if (subcategoryId) {
      baseQuery = baseQuery.eq('subcategory_id', subcategoryId);
    }

    if (platforms && platforms.length > 0) {
      baseQuery = baseQuery.overlaps('supported_platforms', platforms);
    }

    const { data: apps, error } = await baseQuery
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error searching apps:', error);
      throw new Error(`Failed to search apps: ${error.message}`);
    }

    let filteredApps = apps || [];

    // Filter by tags if specified (requires separate query due to junction table)
    if (tagIds && tagIds.length > 0) {
      const { data: appTagData, error: tagError } = await supabase
        .from('app_tags')
        .select('app_id')
        .in('tag_id', tagIds);

      if (tagError) {
        console.error('Error filtering by tags:', tagError);
      } else {
        const appIdsWithTags = new Set(appTagData?.map(item => item.app_id) || []);
        filteredApps = filteredApps.filter(app => appIdsWithTags.has(app.id));
      }
    }

    return filteredApps;
  } catch (error) {
    console.error('Database error in searchAppsAdvanced:', error);
    throw error;
  }
}

export async function getUserApps(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select('*')
      .eq('creator_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching user apps:', error);
      throw new Error(`Failed to fetch user apps: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getUserApps:', error);
    throw error;
  }
}

// Analytics
export async function logUserAnalytics(
  appId: string,
  eventType: 'view' | 'install' | 'purchase' | 'share' | 'rate' | 'favorite',
  userId?: string,
  sessionId?: string,
  platform?: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const { error } = await supabase
      .from('app_analytics')
      .insert([{
        app_id: appId,
        event_type: eventType,
        platform: platform || 'base-app',
        user_id: userId,
        session_id: sessionId,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      }]);

    if (error) {
      console.error('Error logging user analytics:', error);
      // Don't throw error for analytics to not break user experience
    }
  } catch (error) {
    console.error('Database error in logUserAnalytics:', error);
    // Don't throw error for analytics
  }
}

export async function logDeveloperAnalytics(
  appId: string,
  eventType: 'deploy' | 'update' | 'configure' | 'build_success' | 'build_failure',
  userId: string,
  deploymentId?: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const { error } = await supabase
      .from('developer_analytics')
      .insert([{
        app_id: appId,
        event_type: eventType,
        user_id: userId,
        deployment_id: deploymentId,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      }]);

    if (error) {
      console.error('Error logging developer analytics:', error);
      // Don't throw error for analytics
    }
  } catch (error) {
    console.error('Database error in logDeveloperAnalytics:', error);
    // Don't throw error for analytics
  }
}

// Trending & Discovery
export async function getTrendingApps(
  timeframe: '24h' | '7d' | '30d' = '24h',
  limit: number = 20,
  categoryId?: string
): Promise<any[]> {
  try {
    let query = supabase
      .from('trending_apps') // Using the view defined in schema
      .select('*')
      .eq('active', true)
      .eq('status', 'completed');

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }

    // Order by the appropriate trending score
    const orderColumn = timeframe === '24h' ? 'trending_24h' : 
                       timeframe === '7d' ? 'trending_7d' : 'trending_30d';
    
    query = query.order(orderColumn, { ascending: false }).limit(limit);

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching trending apps:', error);
      throw new Error(`Failed to fetch trending apps: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getTrendingApps:', error);
    throw error;
  }
}

export async function searchApps(
  query: string,
  categoryId?: string,
  platforms?: string[],
  limit: number = 20
): Promise<any[]> {
  try {
    let searchQuery = supabase
      .from('apps')
      .select(`
        *,
        categories:category_id (
          id,
          name,
          slug,
          icon,
          color
        ),
        app_trending_scores (
          trending_24h,
          total_views,
          average_rating
        )
      `)
      .eq('active', true)
      .eq('status', 'completed')
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`);

    if (categoryId) {
      searchQuery = searchQuery.eq('category_id', categoryId);
    }

    if (platforms && platforms.length > 0) {
      searchQuery = searchQuery.overlaps('supported_platforms', platforms);
    }

    const { data, error } = await searchQuery
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error searching apps:', error);
      throw new Error(`Failed to search apps: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in searchApps:', error);
    throw error;
  }
}

// Draft Management
export async function saveDraftToDatabase(
  userId: string,
  draftData: {
    userPrompt: string;
    appType: string;
    selectedPlatforms: string[];
    selectedCategory: CategoryString | null;
  }
): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .upsert([{
        creator_id: userId,
        title: 'Draft App',
        description: draftData.userPrompt,
        app_type: draftData.appType,
        supported_platforms: draftData.selectedPlatforms,
        primary_platform: draftData.selectedPlatforms[0] || 'base-app',
        category: draftData.selectedCategory || 'utility', // TEXT field
        generation_prompt: draftData.userPrompt,
        status: 'draft',
        active: false,
        updated_at: new Date().toISOString()
      }])
      .select('id')
      .single();

    if (error) {
      console.error('Error saving draft:', error);
      throw new Error(`Failed to save draft: ${error.message}`);
    }

    return data.id;
  } catch (error) {
    console.error('Database error in saveDraftToDatabase:', error);
    throw error;
  }
}

export async function getUserDrafts(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select('*')
      .eq('creator_id', userId)
      .eq('status', 'draft')
      .order('updated_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error fetching user drafts:', error);
      throw new Error(`Failed to fetch user drafts: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Database error in getUserDrafts:', error);
    throw error;
  }
}

// Platform Statistics
export async function getPlatformStats(): Promise<Record<string, number>> {
  try {
    const { data, error } = await supabase
      .from('apps')
      .select('supported_platforms')
      .eq('active', true)
      .eq('status', 'completed');

    if (error) {
      console.error('Error fetching platform stats:', error);
      throw new Error(`Failed to fetch platform stats: ${error.message}`);
    }

    // Count platform usage
    const stats: Record<string, number> = {};
    data?.forEach(app => {
      app.supported_platforms?.forEach((platform: string) => {
        stats[platform] = (stats[platform] || 0) + 1;
      });
    });

    return stats;
  } catch (error) {
    console.error('Database error in getPlatformStats:', error);
    throw error;
  }
}

// Helper function to check database connection
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('categories')
      .select('id')
      .limit(1);

    return !error;
  } catch (error) {
    console.error('Database connection check failed:', error);
    return false;
  }
}

// Export for use in components
export { supabase };
