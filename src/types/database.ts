export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          wallet_address: string | null
          username: string | null
          display_name: string | null
          avatar_url: string | null
          bio: string | null
          website_url: string | null
          twitter_handle: string | null
          role: string
          total_apps_created: number
          total_revenue: number | null
          reputation_score: number
          verification_status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          wallet_address?: string | null
          username?: string | null
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          website_url?: string | null
          twitter_handle?: string | null
          role?: string
          total_apps_created?: number
          total_revenue?: number | null
          reputation_score?: number
          verification_status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          wallet_address?: string | null
          username?: string | null
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          website_url?: string | null
          twitter_handle?: string | null
          role?: string
          total_apps_created?: number
          total_revenue?: number | null
          reputation_score?: number
          verification_status?: string
          created_at?: string
          updated_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          icon: string
          color: string
          sort_order: number
          active: boolean
          app_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          icon: string
          color?: string
          sort_order?: number
          active?: boolean
          app_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          icon?: string
          color?: string
          sort_order?: number
          active?: boolean
          app_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      subcategories: {
        Row: {
          id: string
          category_id: string
          name: string
          slug: string
          description: string | null
          sort_order: number
          active: boolean
          app_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category_id: string
          name: string
          slug: string
          description?: string | null
          sort_order?: number
          active?: boolean
          app_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category_id?: string
          name?: string
          slug?: string
          description?: string | null
          sort_order?: number
          active?: boolean
          app_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      tags: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          color: string
          usage_count: number
          is_verified: boolean
          created_by: string | null
          search_vector: unknown | null
          popularity_tier: string
          last_used_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          color?: string
          usage_count?: number
          is_verified?: boolean
          created_by?: string | null
          search_vector?: unknown | null
          popularity_tier?: string
          last_used_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          color?: string
          usage_count?: number
          is_verified?: boolean
          created_by?: string | null
          search_vector?: unknown | null
          popularity_tier?: string
          last_used_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      apps: {
        Row: {
          id: string
          title: string
          description: string | null
          short_description: string | null
          creator_id: string
          category_id: string
          subcategory_id: string | null
          app_type: string
          supported_platforms: string[]
          primary_platform: string
          generation_prompt: string | null
          v0_chat_id: string | null
          status: string
          featured: boolean
          active: boolean
          app_code: string | null
          app_bundle_hash: string | null
          preview_images: string[] | null
          demo_url: string | null
          nft_contract_address: string | null
          nft_token_id: number | null
          price_eth: number | null
          price_usd: number | null
          download_count: number
          view_count: number
          rating_avg: number | null
          rating_count: number
          trending_score: number
          version: string | null
          created_at: string
          updated_at: string
          published_at: string | null
          search_vector: unknown | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          short_description?: string | null
          creator_id: string
          category_id: string
          subcategory_id?: string | null
          app_type: string
          supported_platforms?: string[]
          primary_platform?: string
          generation_prompt?: string | null
          v0_chat_id?: string | null
          status?: string
          featured?: boolean
          active?: boolean
          app_code?: string | null
          app_bundle_hash?: string | null
          preview_images?: string[] | null
          demo_url?: string | null
          nft_contract_address?: string | null
          nft_token_id?: number | null
          price_eth?: number | null
          price_usd?: number | null
          download_count?: number
          view_count?: number
          rating_avg?: number | null
          rating_count?: number
          trending_score?: number
          version?: string | null
          created_at?: string
          updated_at?: string
          published_at?: string | null
          search_vector?: unknown | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          short_description?: string | null
          creator_id?: string
          category_id?: string
          subcategory_id?: string | null
          app_type?: string
          supported_platforms?: string[]
          primary_platform?: string
          generation_prompt?: string | null
          v0_chat_id?: string | null
          status?: string
          featured?: boolean
          active?: boolean
          app_code?: string | null
          app_bundle_hash?: string | null
          preview_images?: string[] | null
          demo_url?: string | null
          nft_contract_address?: string | null
          nft_token_id?: number | null
          price_eth?: number | null
          price_usd?: number | null
          download_count?: number
          view_count?: number
          rating_avg?: number | null
          rating_count?: number
          trending_score?: number
          version?: string | null
          created_at?: string
          updated_at?: string
          published_at?: string | null
          search_vector?: unknown | null
        }
      }
      app_tags: {
        Row: {
          id: string
          app_id: string
          tag_id: string
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          app_id: string
          tag_id: string
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          app_id?: string
          tag_id?: string
          created_by?: string | null
          created_at?: string
        }
      }
      oauth_states: {
        Row: {
          id: string
          user_id: string | null
          provider: string
          state: string
          created_at: string
          expires_at: string
          used_at: string | null
          ip_address: unknown | null
          user_agent: string | null
          cleanup_after: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          provider: string
          state: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          ip_address?: unknown | null
          user_agent?: string | null
          cleanup_after?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          provider?: string
          state?: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          ip_address?: unknown | null
          user_agent?: string | null
          cleanup_after?: string
        }
      }
      github_connections: {
        Row: {
          id: string
          user_id: string
          github_user_id: number
          username: string
          display_name: string | null
          avatar_url: string | null
          connected_at: string
          last_sync: string
          connection_status: string
          scopes: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          github_user_id: number
          username: string
          display_name?: string | null
          avatar_url?: string | null
          connected_at?: string
          last_sync?: string
          connection_status?: string
          scopes?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          github_user_id?: number
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          connected_at?: string
          last_sync?: string
          connection_status?: string
          scopes?: string[] | null
          created_at?: string
          updated_at?: string
        }
      }
      vercel_connections: {
        Row: {
          id: string
          user_id: string
          vercel_user_id: string
          username: string
          display_name: string | null
          avatar_url: string | null
          team_id: string | null
          team_name: string | null
          connected_at: string
          last_sync: string
          connection_status: string
          scopes: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          vercel_user_id: string
          username: string
          display_name?: string | null
          avatar_url?: string | null
          team_id?: string | null
          team_name?: string | null
          connected_at?: string
          last_sync?: string
          connection_status?: string
          scopes?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          vercel_user_id?: string
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          team_id?: string | null
          team_name?: string | null
          connected_at?: string
          last_sync?: string
          connection_status?: string
          scopes?: string[] | null
          created_at?: string
          updated_at?: string
        }
      }
      app_deployments: {
        Row: {
          id: string
          user_id: string
          app_name: string
          app_description: string | null
          platform_type: string
          github_repo_url: string | null
          github_repo_name: string | null
          vercel_project_id: string | null
          vercel_deployment_url: string | null
          vercel_deployment_id: string | null
          deployment_status: string
          build_command: string | null
          output_directory: string | null
          environment_variables: Json | null
          generation_session_id: string | null
          ai_model: string | null
          generation_prompt: string | null
          build_time_seconds: number | null
          bundle_size_mb: number | null
          started_at: string
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          app_name: string
          app_description?: string | null
          platform_type: string
          github_repo_url?: string | null
          github_repo_name?: string | null
          vercel_project_id?: string | null
          vercel_deployment_url?: string | null
          vercel_deployment_id?: string | null
          deployment_status?: string
          build_command?: string | null
          output_directory?: string | null
          environment_variables?: Json | null
          generation_session_id?: string | null
          ai_model?: string | null
          generation_prompt?: string | null
          build_time_seconds?: number | null
          bundle_size_mb?: number | null
          started_at?: string
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          app_name?: string
          app_description?: string | null
          platform_type?: string
          github_repo_url?: string | null
          github_repo_name?: string | null
          vercel_project_id?: string | null
          vercel_deployment_url?: string | null
          vercel_deployment_id?: string | null
          deployment_status?: string
          build_command?: string | null
          output_directory?: string | null
          environment_variables?: Json | null
          generation_session_id?: string | null
          ai_model?: string | null
          generation_prompt?: string | null
          build_time_seconds?: number | null
          bundle_size_mb?: number | null
          started_at?: string
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      app_generation_sessions: {
        Row: {
          id: string
          user_id: string
          prompt: string
          enhanced_prompt: string | null
          platform_targets: string[]
          ai_model: string | null
          model_version: string | null
          status: string
          generated_code: Json | null
          file_structure: Json | null
          dependencies: Json | null
          generation_time_seconds: number | null
          tokens_used: number | null
          error_message: string | null
          retry_count: number
          started_at: string
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          prompt: string
          enhanced_prompt?: string | null
          platform_targets: string[]
          ai_model?: string | null
          model_version?: string | null
          status?: string
          generated_code?: Json | null
          file_structure?: Json | null
          dependencies?: Json | null
          generation_time_seconds?: number | null
          tokens_used?: number | null
          error_message?: string | null
          retry_count?: number
          started_at?: string
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          prompt?: string
          enhanced_prompt?: string | null
          platform_targets?: string[]
          ai_model?: string | null
          model_version?: string | null
          status?: string
          generated_code?: Json | null
          file_structure?: Json | null
          dependencies?: Json | null
          generation_time_seconds?: number | null
          tokens_used?: number | null
          error_message?: string | null
          retry_count?: number
          started_at?: string
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      category_hierarchy: {
        Row: {
          category_id: string
          category_name: string
          category_slug: string
          category_icon: string
          category_color: string
          category_app_count: number
          subcategory_id: string | null
          subcategory_name: string | null
          subcategory_slug: string | null
          subcategory_app_count: number | null
        }
      }
    }
    Functions: {
      search_tags_ranked: {
        Args: {
          search_query: string
          limit_count?: number
          offset_count?: number
          category_context?: string
        }
        Returns: {
          tag_id: string
          tag_name: string
          tag_slug: string
          tag_description: string | null
          usage_count: number
          is_verified: boolean
          color: string
          popularity_tier: string
          search_rank: number
        }[]
      }
      find_similar_tags: {
        Args: {
          input_tag: string
          similarity_threshold?: number
        }
        Returns: {
          tag_id: string
          tag_name: string
          usage_count: number
          similarity_score: number
          is_verified: boolean
        }[]
      }
      cleanup_expired_oauth_states: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_type: 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao'
      platform_type: 'base-app' | 'farcaster' | 'telegram' | 'pwa'
      app_status: 'draft' | 'pending_review' | 'approved' | 'rejected' | 'published' | 'generating' | 'completed' | 'failed'
      popularity_tier: 'new' | 'emerging' | 'popular' | 'very_popular'
      deployment_status: 'pending' | 'building' | 'ready' | 'error' | 'cancelled'
      generation_status: 'pending' | 'generating' | 'completed' | 'failed' | 'cancelled'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper types for better type safety
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
export type Functions<T extends keyof Database['public']['Functions']> = Database['public']['Functions'][T]

// Specific type exports for common use
export type Category = Tables<'categories'>
export type Subcategory = Tables<'subcategories'>
export type Tag = Tables<'tags'>
export type App = Tables<'apps'>
export type AppTag = Tables<'app_tags'>
export type AppDeployment = Tables<'app_deployments'>
export type AppGenerationSession = Tables<'app_generation_sessions'>
export type CategoryHierarchy = Database['public']['Views']['category_hierarchy']['Row']

// Insert types
export type CategoryInsert = TablesInsert<'categories'>
export type SubcategoryInsert = TablesInsert<'subcategories'>
export type TagInsert = TablesInsert<'tags'>
export type AppInsert = TablesInsert<'apps'>
export type AppTagInsert = TablesInsert<'app_tags'>

// Update types
export type CategoryUpdate = TablesUpdate<'categories'>
export type SubcategoryUpdate = TablesUpdate<'subcategories'>
export type TagUpdate = TablesUpdate<'tags'>
export type AppUpdate = TablesUpdate<'apps'>

// Enum types
export type AppType = Enums<'app_type'>
export type PlatformType = Enums<'platform_type'>
export type AppStatus = Enums<'app_status'>
export type PopularityTier = Enums<'popularity_tier'>
export type DeploymentStatus = Enums<'deployment_status'>
export type GenerationStatus = Enums<'generation_status'>

// Function return types
export type TagSearchResult = Functions<'search_tags_ranked'>['Returns'][0]
export type SimilarTagResult = Functions<'find_similar_tags'>['Returns'][0]
