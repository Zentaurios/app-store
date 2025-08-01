'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth-server';
import { z } from 'zod';
import { 
  CreateAppSchema, 
  CreateTagSchema, 
  TagSearchSchema,
  type CreateAppData,
  type CreateTagData,
  type TagSearchData
} from '@/lib/schemas';
import type { 
  Category, 
  Subcategory, 
  Tag, 
  AppInsert,
  TagSearchResult,
  SimilarTagResult,
  AppType,
  PlatformType 
} from '@/types/database';

// ===========================================
// CATEGORY & SUBCATEGORY ACTIONS
// ===========================================

export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = await createClient();
    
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
    console.error('Server error in getCategories:', error);
    throw new Error('Failed to fetch categories');
  }
}

export async function getSubcategoriesByCategory(categoryId: string): Promise<Subcategory[]> {
  try {
    const supabase = await createClient();
    
    // Validate category ID
    if (!categoryId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId)) {
      throw new Error('Invalid category ID');
    }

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
    console.error('Server error in getSubcategoriesByCategory:', error);
    throw new Error('Failed to fetch subcategories');
  }
}

export async function getCategoryHierarchy() {
  try {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('category_hierarchy')
      .select('*');

    if (error) {
      console.error('Error fetching category hierarchy:', error);
      throw new Error(`Failed to fetch category hierarchy: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Server error in getCategoryHierarchy:', error);
    throw new Error('Failed to fetch category hierarchy');
  }
}

// ===========================================
// TAG MANAGEMENT ACTIONS
// ===========================================

export async function searchTags(params: TagSearchData): Promise<TagSearchResult[]> {
  try {
    const validatedParams = TagSearchSchema.parse(params);
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('search_tags_ranked', {
      search_query: validatedParams.query,
      limit_count: validatedParams.limit,
      offset_count: validatedParams.offset,
      category_context: validatedParams.category_context || null,
    });

    if (error) {
      console.error('Error searching tags:', error);
      throw new Error(`Failed to search tags: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Server error in searchTags:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Invalid search parameters: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to search tags');
  }
}

export async function getPopularTags(limit: number = 20): Promise<Tag[]> {
  try {
    const supabase = await createClient();
    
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
    console.error('Server error in getPopularTags:', error);
    throw new Error('Failed to fetch popular tags');
  }
}

export async function createTag(tagData: CreateTagData): Promise<Tag> {
  try {
    // Authenticate user
    const { user, error: authError } = await getCurrentUser();
    if (authError || !user) {
      throw new Error('Authentication required');
    }

    // Validate input
    const validatedData = CreateTagSchema.parse(tagData);
    
    const supabase = await createClient();
    
    // Check for similar tags first
    const { data: similarTags } = await supabase.rpc('find_similar_tags', {
      input_tag: validatedData.name,
      similarity_threshold: 0.8
    });

    if (similarTags && similarTags.length > 0) {
      throw new Error(`Similar tag already exists: "${similarTags[0].tag_name}". Consider using the existing tag.`);
    }

    // Create slug
    const slug = validatedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    // Insert new tag
    const { data, error } = await supabase
      .from('tags')
      .insert([{
        name: validatedData.name.trim(),
        slug,
        description: validatedData.description?.trim() || null,
        color: validatedData.color || '#6B7280',
        created_by: user.id,
      }])
      .select('*')
      .single();

    if (error) {
      console.error('Error creating tag:', error);
      if (error.code === '23505') { // Unique constraint violation
        throw new Error('A tag with this name already exists');
      }
      throw new Error(`Failed to create tag: ${error.message}`);
    }

    revalidatePath('/dashboard/create');
    return data;
  } catch (error) {
    console.error('Server error in createTag:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Invalid tag data: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw error;
  }
}

export async function findSimilarTags(inputTag: string, threshold: number = 0.6): Promise<SimilarTagResult[]> {
  try {
    if (!inputTag.trim()) {
      return [];
    }

    const supabase = await createClient();
    
    const { data, error } = await supabase.rpc('find_similar_tags', {
      input_tag: inputTag.trim(),
      similarity_threshold: threshold
    });

    if (error) {
      console.error('Error finding similar tags:', error);
      throw new Error(`Failed to find similar tags: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Server error in findSimilarTags:', error);
    throw new Error('Failed to find similar tags');
  }
}

// ===========================================
// APP CREATION ACTIONS
// ===========================================

export async function createApp(appData: CreateAppData): Promise<string> {
  try {
    // Authenticate user
    const { user, error: authError } = await getCurrentUser();
    if (authError || !user) {
      throw new Error('Authentication required');
    }

    // Validate input
    const validatedData = CreateAppSchema.parse(appData);
    
    const supabase = await createClient();

    // Verify category exists
    const { data: category, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('id', validatedData.category_id)
      .eq('active', true)
      .single();

    if (categoryError || !category) {
      throw new Error('Invalid category selected');
    }

    // Verify subcategory if provided
    if (validatedData.subcategory_id) {
      const { data: subcategory, error: subcategoryError } = await supabase
        .from('subcategories')
        .select('id')
        .eq('id', validatedData.subcategory_id)
        .eq('category_id', validatedData.category_id)
        .eq('active', true)
        .single();

      if (subcategoryError || !subcategory) {
        throw new Error('Invalid subcategory selected');
      }
    }

    // Validate primary platform is in supported platforms
    if (!validatedData.supported_platforms.includes(validatedData.primary_platform)) {
      throw new Error('Primary platform must be included in supported platforms');
    }

    // Create app
    const appInsert: AppInsert = {
      title: validatedData.title.trim(),
      description: validatedData.description.trim(),
      short_description: validatedData.short_description?.trim() || null,
      creator_id: user.id,
      category_id: validatedData.category_id,
      subcategory_id: validatedData.subcategory_id || null,
      app_type: validatedData.app_type,
      supported_platforms: validatedData.supported_platforms,
      primary_platform: validatedData.primary_platform,
      generation_prompt: validatedData.generation_prompt.trim(),
      status: 'draft',
      active: true,
    };

    const { data: app, error: appError } = await supabase
      .from('apps')
      .insert([appInsert])
      .select('id')
      .single();

    if (appError) {
      console.error('Error creating app:', appError);
      throw new Error(`Failed to create app: ${appError.message}`);
    }

    const appId = app.id;

    // Add tags if provided
    if (validatedData.tags && validatedData.tags.length > 0) {
      await addTagsToApp(appId, validatedData.tags, user.id);
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/apps');
    revalidatePath('/dashboard/create');

    return appId;
  } catch (error) {
    console.error('Server error in createApp:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Invalid app data: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw error;
  }
}

export async function addTagsToApp(appId: string, tagIds: string[], userId: string): Promise<void> {
  try {
    const supabase = await createClient();

    // Verify user owns the app
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('creator_id')
      .eq('id', appId)
      .single();

    if (appError || !app || app.creator_id !== userId) {
      throw new Error('App not found or unauthorized');
    }

    // Verify all tags exist
    const { data: tags, error: tagError } = await supabase
      .from('tags')
      .select('id')
      .in('id', tagIds);

    if (tagError || !tags || tags.length !== tagIds.length) {
      throw new Error('One or more tags not found');
    }

    // Create app-tag relationships
    const appTags = tagIds.map(tagId => ({
      app_id: appId,
      tag_id: tagId,
      created_by: userId,
    }));

    const { error: insertError } = await supabase
      .from('app_tags')
      .insert(appTags);

    if (insertError) {
      console.error('Error adding tags to app:', insertError);
      if (insertError.code === '23505') { // Unique constraint violation
        throw new Error('One or more tags are already associated with this app');
      }
      throw new Error(`Failed to add tags to app: ${insertError.message}`);
    }

    revalidatePath('/dashboard/create');
  } catch (error) {
    console.error('Server error in addTagsToApp:', error);
    throw error;
  }
}

export async function updateAppTags(appId: string, tagIds: string[], userId: string): Promise<void> {
  try {
    const supabase = await createClient();

    // Verify user owns the app
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('creator_id')
      .eq('id', appId)
      .single();

    if (appError || !app || app.creator_id !== userId) {
      throw new Error('App not found or unauthorized');
    }

    // Remove all existing tags
    await supabase
      .from('app_tags')
      .delete()
      .eq('app_id', appId);

    // Add new tags if provided
    if (tagIds.length > 0) {
      await addTagsToApp(appId, tagIds, userId);
    }

    revalidatePath('/dashboard/create');
  } catch (error) {
    console.error('Server error in updateAppTags:', error);
    throw error;
  }
}

export async function saveDraft(appData: Partial<CreateAppData>): Promise<string> {
  try {
    // Authenticate user
    const { user, error: authError } = await getCurrentUser();
    if (authError || !user) {
      throw new Error('Authentication required');
    }

    const supabase = await createClient();

    // Minimal validation for draft
    if (!appData.title || appData.title.trim().length === 0) {
      throw new Error('Title is required for draft');
    }

    const draftInsert: Partial<AppInsert> = {
      title: appData.title.trim(),
      description: appData.description?.trim() || 'Draft app',
      creator_id: user.id,
      category_id: appData.category_id || null,
      subcategory_id: appData.subcategory_id || null,
      app_type: appData.app_type || 'utility-app',
      supported_platforms: appData.supported_platforms || ['base-app'],
      primary_platform: appData.primary_platform || 'base-app',
      generation_prompt: appData.generation_prompt?.trim() || null,
      status: 'draft',
      active: false, // Drafts are inactive until completed
    };

    const { data: app, error: appError } = await supabase
      .from('apps')
      .insert([draftInsert])
      .select('id')
      .single();

    if (appError) {
      console.error('Error saving draft:', appError);
      throw new Error(`Failed to save draft: ${appError.message}`);
    }

    revalidatePath('/dashboard/create');
    return app.id;
  } catch (error) {
    console.error('Server error in saveDraft:', error);
    throw error;
  }
}

export async function getUserDrafts(userId: string) {
  try {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('apps')
      .select(`
        *,
        categories (
          id,
          name,
          slug,
          icon,
          color
        ),
        subcategories (
          id,
          name,
          slug
        )
      `)
      .eq('creator_id', userId)
      .eq('status', 'draft')
      .order('updated_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error fetching user drafts:', error);
      throw new Error(`Failed to fetch drafts: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    console.error('Server error in getUserDrafts:', error);
    throw new Error('Failed to fetch drafts');
  }
}

export async function deleteApp(appId: string): Promise<void> {
  try {
    // Authenticate user
    const { user, error: authError } = await getCurrentUser();
    if (authError || !user) {
      throw new Error('Authentication required');
    }

    const supabase = await createClient();

    // Verify user owns the app
    const { data: app, error: appError } = await supabase
      .from('apps')
      .select('creator_id')
      .eq('id', appId)
      .single();

    if (appError || !app || app.creator_id !== user.id) {
      throw new Error('App not found or unauthorized');
    }

    // Delete the app (cascading will handle app_tags)
    const { error: deleteError } = await supabase
      .from('apps')
      .delete()
      .eq('id', appId);

    if (deleteError) {
      console.error('Error deleting app:', deleteError);
      throw new Error(`Failed to delete app: ${deleteError.message}`);
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/apps');
    revalidatePath('/dashboard/create');
  } catch (error) {
    console.error('Server error in deleteApp:', error);
    throw error;
  }
}

// ===========================================
// UTILITY FUNCTIONS
// ===========================================

export async function validateAppData(appData: CreateAppData): Promise<{ valid: boolean; errors: string[] }> {
  try {
    CreateAppSchema.parse(appData);

    const supabase = await createClient();
    const errors: string[] = [];

    // Check if category exists and is active
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('id', appData.category_id)
      .eq('active', true)
      .single();

    if (!category) {
      errors.push('Selected category is not valid');
    }

    // Check subcategory if provided
    if (appData.subcategory_id) {
      const { data: subcategory } = await supabase
        .from('subcategories')
        .select('id')
        .eq('id', appData.subcategory_id)
        .eq('category_id', appData.category_id)
        .eq('active', true)
        .single();

      if (!subcategory) {
        errors.push('Selected subcategory is not valid for this category');
      }
    }

    // Validate primary platform
    if (!appData.supported_platforms.includes(appData.primary_platform)) {
      errors.push('Primary platform must be included in supported platforms');
    }

    return { valid: errors.length === 0, errors };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        valid: false,
        errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
      };
    }
    return { valid: false, errors: ['Validation failed'] };
  }
}


