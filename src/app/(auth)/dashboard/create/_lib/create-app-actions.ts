'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { 
  categoryInsertSchema,
  subcategoryInsertSchema,
  tagInsertSchema,
  tagCreateFromInputSchema,
  appInsertSchema,
  completeAppCreationFormSchema,
  tagSearchSchema,
  generateSlug,
  type ApiResponse,
  type PaginatedResponse
} from '../_lib/validation-schemas'
import type { 
  Category, 
  Subcategory, 
  Tag, 
  App,
  TagSearchResult,
  SimilarTagResult,
  AppCreationData,
  TagCreationData
} from '../_types/create-app-types'

// ===========================================
// CATEGORY ACTIONS
// ===========================================

export async function getCategories(): Promise<ApiResponse<Category[]>> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Error fetching categories:', error)
      return {
        success: false,
        error: 'Failed to fetch categories'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in getCategories:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getCategoryById(categoryId: string): Promise<ApiResponse<Category>> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', categoryId)
      .eq('active', true)
      .single()

    if (error) {
      console.error('Error fetching category:', error)
      return {
        success: false,
        error: 'Category not found'
      }
    }

    return {
      success: true,
      data
    }
  } catch (error) {
    console.error('Server error in getCategoryById:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// ===========================================
// SUBCATEGORY ACTIONS
// ===========================================

export async function getSubcategoriesByCategory(categoryId: string): Promise<ApiResponse<Subcategory[]>> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', categoryId)
      .eq('active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Error fetching subcategories:', error)
      return {
        success: false,
        error: 'Failed to fetch subcategories'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in getSubcategoriesByCategory:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// ===========================================
// TAG ACTIONS
// ===========================================

export async function searchTags(
  query: string, 
  limit: number = 20, 
  categoryContext?: string
): Promise<ApiResponse<TagSearchResult[]>> {
  try {
    // Validate input
    const validatedInput = tagSearchSchema.parse({ query, limit, category_context: categoryContext })
    
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .rpc('search_tags_ranked', {
        search_query: validatedInput.query,
        limit_count: validatedInput.limit,
        offset_count: 0,
        category_context: validatedInput.category_context
      })

    if (error) {
      console.error('Error searching tags:', error)
      return {
        success: false,
        error: 'Failed to search tags'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in searchTags:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function findSimilarTags(tagName: string): Promise<ApiResponse<SimilarTagResult[]>> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .rpc('find_similar_tags', {
        input_tag: tagName,
        similarity_threshold: 0.6
      })

    if (error) {
      console.error('Error finding similar tags:', error)
      return {
        success: false,
        error: 'Failed to find similar tags'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in findSimilarTags:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getPopularTags(limit: number = 20): Promise<ApiResponse<Tag[]>> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .gt('usage_count', 0)
      .order('usage_count', { ascending: false })
      .order('name', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('Error fetching popular tags:', error)
      return {
        success: false,
        error: 'Failed to fetch popular tags'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in getPopularTags:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function createTag(tagData: TagCreationData): Promise<ApiResponse<Tag>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Validate input
    const validatedData = tagCreateFromInputSchema.parse(tagData)
    
    // Check for similar tags first
    const similarResponse = await findSimilarTags(validatedData.name)
    if (similarResponse.success && similarResponse.data && similarResponse.data.length > 0) {
      const exactMatch = similarResponse.data.find(
        tag => tag.tag_name.toLowerCase() === validatedData.name.toLowerCase()
      )
      if (exactMatch) {
        return {
          success: false,
          error: `Tag "${validatedData.name}" already exists`
        }
      }
    }

    const supabase = await createClient()
    
    // Generate slug
    const slug = generateSlug(validatedData.name)
    
    // Prepare insert data
    const insertData = tagInsertSchema.parse({
      name: validatedData.name,
      slug,
      description: validatedData.description,
      color: validatedData.color || '#6B7280',
      created_by: user.id
    })

    const { data, error } = await supabase
      .from('tags')
      .insert(insertData)
      .select('*')
      .single()

    if (error) {
      console.error('Error creating tag:', error)
      if (error.code === '23505') { // Unique constraint violation
        return {
          success: false,
          error: 'A tag with this name already exists'
        }
      }
      return {
        success: false,
        error: 'Failed to create tag'
      }
    }

    // Revalidate tags cache
    revalidatePath('/dashboard/create')

    return {
      success: true,
      data,
      message: 'Tag created successfully'
    }
  } catch (error) {
    console.error('Server error in createTag:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getOrCreateTag(tagData: TagCreationData): Promise<ApiResponse<Tag>> {
  try {
    const supabase = await createClient()
    
    // First try to find existing tag
    const { data: existingTag, error: selectError } = await supabase
      .from('tags')
      .select('*')
      .eq('name', tagData.name.trim())
      .single()

    if (existingTag) {
      return {
        success: true,
        data: existingTag,
        message: 'Tag already exists'
      }
    }

    // Tag doesn't exist, create it
    return await createTag(tagData)
  } catch (error) {
    console.error('Server error in getOrCreateTag:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// ===========================================
// APP CREATION ACTIONS
// ===========================================

export async function createApp(formData: AppCreationData): Promise<ApiResponse<string>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Ensure creator_id matches authenticated user
    formData.creator_id = user.id

    // Validate input data
    const validatedData = appInsertSchema.parse(formData)

    const supabase = await createClient()

    // Insert app
    const { data: appData, error: appError } = await supabase
      .from('apps')
      .insert(validatedData)
      .select('id')
      .single()

    if (appError) {
      console.error('Error creating app:', appError)
      return {
        success: false,
        error: 'Failed to create app'
      }
    }

    const appId = appData.id

    // Add tags if provided
    if (formData.tags && formData.tags.length > 0) {
      const tagInserts = formData.tags.map(tagId => ({
        app_id: appId,
        tag_id: tagId,
        created_by: user.id
      }))

      const { error: tagError } = await supabase
        .from('app_tags')
        .insert(tagInserts)

      if (tagError) {
        console.error('Error adding tags to app:', tagError)
        // Don't fail the whole operation for tag errors
      }
    }

    // Revalidate relevant paths
    revalidatePath('/dashboard/apps')
    revalidatePath('/dashboard/create')

    return {
      success: true,
      data: appId,
      message: 'App created successfully'
    }
  } catch (error) {
    console.error('Server error in createApp:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function updateApp(appId: string, updateData: Partial<AppCreationData>): Promise<ApiResponse<void>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    const supabase = await createClient()

    // Verify user owns the app
    const { data: existingApp, error: checkError } = await supabase
      .from('apps')
      .select('creator_id')
      .eq('id', appId)
      .single()

    if (checkError || !existingApp) {
      return {
        success: false,
        error: 'App not found'
      }
    }

    if (existingApp.creator_id !== user.id) {
      return {
        success: false,
        error: 'Unauthorized to update this app'
      }
    }

    // Prepare update data (exclude tags from main update)
    const { tags, ...appUpdateData } = updateData
    
    // Update app
    const { error: updateError } = await supabase
      .from('apps')
      .update({
        ...appUpdateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', appId)

    if (updateError) {
      console.error('Error updating app:', updateError)
      return {
        success: false,
        error: 'Failed to update app'
      }
    }

    // Update tags if provided
    if (tags !== undefined) {
      // Remove existing tags
      await supabase
        .from('app_tags')
        .delete()
        .eq('app_id', appId)

      // Add new tags
      if (tags.length > 0) {
        const tagInserts = tags.map(tagId => ({
          app_id: appId,
          tag_id: tagId,
          created_by: user.id
        }))

        const { error: tagError } = await supabase
          .from('app_tags')
          .insert(tagInserts)

        if (tagError) {
          console.error('Error updating app tags:', tagError)
        }
      }
    }

    // Revalidate relevant paths
    revalidatePath('/dashboard/apps')
    revalidatePath(`/apps/${appId}`)

    return {
      success: true,
      message: 'App updated successfully'
    }
  } catch (error) {
    console.error('Server error in updateApp:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getUserApps(): Promise<ApiResponse<App[]>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    const supabase = await createClient()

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
      .eq('creator_id', user.id)
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Error fetching user apps:', error)
      return {
        success: false,
        error: 'Failed to fetch apps'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in getUserApps:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getAppById(appId: string): Promise<ApiResponse<App>> {
  try {
    const supabase = await createClient()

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
        ),
        app_tags (
          tags (
            id,
            name,
            slug,
            color,
            is_verified
          )
        )
      `)
      .eq('id', appId)
      .single()

    if (error) {
      console.error('Error fetching app:', error)
      return {
        success: false,
        error: 'App not found'
      }
    }

    return {
      success: true,
      data
    }
  } catch (error) {
    console.error('Server error in getAppById:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function deleteApp(appId: string): Promise<ApiResponse<void>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    const supabase = await createClient()

    // Verify user owns the app
    const { data: existingApp, error: checkError } = await supabase
      .from('apps')
      .select('creator_id')
      .eq('id', appId)
      .single()

    if (checkError || !existingApp) {
      return {
        success: false,
        error: 'App not found'
      }
    }

    if (existingApp.creator_id !== user.id) {
      return {
        success: false,
        error: 'Unauthorized to delete this app'
      }
    }

    // Delete app (tags will be deleted automatically due to CASCADE)
    const { error: deleteError } = await supabase
      .from('apps')
      .delete()
      .eq('id', appId)

    if (deleteError) {
      console.error('Error deleting app:', deleteError)
      return {
        success: false,
        error: 'Failed to delete app'
      }
    }

    // Revalidate relevant paths
    revalidatePath('/dashboard/apps')

    return {
      success: true,
      message: 'App deleted successfully'
    }
  } catch (error) {
    console.error('Server error in deleteApp:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// ===========================================
// DRAFT MANAGEMENT
// ===========================================

export async function saveAppAsDraft(formData: Partial<AppCreationData>): Promise<ApiResponse<string>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    // Set required fields for draft
    const draftData: AppCreationData = {
      title: formData.title || 'Untitled App',
      description: formData.description,
      creator_id: user.id,
      category_id: formData.category_id || '', // Will need to handle this validation
      app_type: formData.app_type || 'utility-app',
      supported_platforms: formData.supported_platforms || ['base-app'],
      primary_platform: formData.primary_platform || 'base-app',
      status: 'draft',
      ...formData
    }

    return await createApp(draftData)
  } catch (error) {
    console.error('Server error in saveAppAsDraft:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

export async function getUserDrafts(): Promise<ApiResponse<App[]>> {
  try {
    // Get current user
    const { user, error: authError } = await getCurrentUser()
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      }
    }

    const supabase = await createClient()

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
        )
      `)
      .eq('creator_id', user.id)
      .eq('status', 'draft')
      .order('updated_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching user drafts:', error)
      return {
        success: false,
        error: 'Failed to fetch drafts'
      }
    }

    return {
      success: true,
      data: data || []
    }
  } catch (error) {
    console.error('Server error in getUserDrafts:', error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

// ===========================================
// UTILITY ACTIONS
// ===========================================

export async function validateAppData(formData: any): Promise<ApiResponse<any>> {
  try {
    const validatedData = completeAppCreationFormSchema.parse(formData)
    return {
      success: true,
      data: validatedData,
      message: 'Validation successful'
    }
  } catch (error) {
    console.error('Validation error:', error)
    return {
      success: false,
      error: 'Validation failed'
    }
  }
}

export async function checkDatabaseConnection(): Promise<ApiResponse<boolean>> {
  try {
    const supabase = await createClient()
    
    const { error } = await supabase
      .from('categories')
      .select('id')
      .limit(1)

    return {
      success: true,
      data: !error
    }
  } catch (error) {
    console.error('Database connection check failed:', error)
    return {
      success: false,
      data: false,
      error: 'Database connection failed'
    }
  }
}
