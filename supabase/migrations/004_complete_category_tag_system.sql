-- ===========================================
-- COMPLETE CATEGORY & TAG SYSTEM MIGRATION
-- Base App Store - Advanced Implementation
-- ===========================================
-- This migration creates the comprehensive category system
-- with smart tag functionality and performance optimizations
-- ===========================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS "unaccent"; -- For accent-insensitive search

-- ===========================================
-- MAIN CATEGORIES TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT NOT NULL, -- Emoji or icon identifier
  color TEXT NOT NULL DEFAULT '#6B7280', -- Hex color code
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  app_count INTEGER NOT NULL DEFAULT 0, -- Auto-updated via triggers
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===========================================
-- SUBCATEGORIES TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS public.subcategories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  app_count INTEGER NOT NULL DEFAULT 0, -- Auto-updated via triggers
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique slug within category
  UNIQUE(category_id, slug)
);

-- ===========================================
-- ADVANCED TAGS TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS public.tags (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT NOT NULL DEFAULT '#6B7280', -- Hex color code
  usage_count INTEGER NOT NULL DEFAULT 0, -- Auto-updated via triggers
  is_verified BOOLEAN NOT NULL DEFAULT false, -- Admin-verified tags
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Advanced fields for smart functionality
  search_vector tsvector, -- Full-text search vector
  popularity_tier TEXT DEFAULT 'new' CHECK (popularity_tier IN ('new', 'emerging', 'popular', 'very_popular')),
  last_used_at TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===========================================
-- TAG CLUSTERS FOR ORGANIZATION
-- ===========================================

CREATE TABLE IF NOT EXISTS public.tag_clusters (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#6B7280',
  icon TEXT,
  sort_order INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Link tags to clusters (many-to-many)
CREATE TABLE IF NOT EXISTS public.tag_cluster_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  cluster_id UUID NOT NULL REFERENCES public.tag_clusters(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  relevance_score DECIMAL(3,2) DEFAULT 1.0, -- How relevant is this tag to the cluster
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(cluster_id, tag_id)
);

-- ===========================================
-- APP-TAG JUNCTION TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS public.app_tags (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  app_id UUID NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint: one tag per app
  UNIQUE(app_id, tag_id)
);

-- ===========================================
-- UPDATE APPS TABLE
-- ===========================================

-- Add new category_id and subcategory_id columns
ALTER TABLE public.apps 
ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.categories(id),
ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES public.subcategories(id);

-- ===========================================
-- PERFORMANCE INDEXES
-- ===========================================

-- Categories
CREATE INDEX IF NOT EXISTS idx_categories_active ON public.categories(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON public.categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- Subcategories
CREATE INDEX IF NOT EXISTS idx_subcategories_category_id ON public.subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_subcategories_active ON public.subcategories(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_subcategories_sort_order ON public.subcategories(category_id, sort_order);

-- Advanced tag indexes for performance and fuzzy search
CREATE INDEX IF NOT EXISTS idx_tags_name_lower ON public.tags(lower(name));
CREATE INDEX IF NOT EXISTS idx_tags_name_trgm ON public.tags USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tags_search_vector ON public.tags USING gin (search_vector);
CREATE INDEX IF NOT EXISTS idx_tags_usage_count ON public.tags(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_tags_popularity ON public.tags(popularity_tier, usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_tags_verified ON public.tags(is_verified) WHERE is_verified = true;
CREATE INDEX IF NOT EXISTS idx_tags_last_used ON public.tags(last_used_at DESC) WHERE last_used_at IS NOT NULL;

-- Tag Clusters
CREATE INDEX IF NOT EXISTS idx_tag_clusters_active ON public.tag_clusters(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_tag_cluster_members_cluster ON public.tag_cluster_members(cluster_id);
CREATE INDEX IF NOT EXISTS idx_tag_cluster_members_tag ON public.tag_cluster_members(tag_id);

-- App Tags
CREATE INDEX IF NOT EXISTS idx_app_tags_app_id ON public.app_tags(app_id);
CREATE INDEX IF NOT EXISTS idx_app_tags_tag_id ON public.app_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_app_tags_created_at ON public.app_tags(created_at DESC);

-- Apps table indexes for new columns
CREATE INDEX IF NOT EXISTS idx_apps_category_id ON public.apps(category_id);
CREATE INDEX IF NOT EXISTS idx_apps_subcategory_id ON public.apps(subcategory_id);

-- ===========================================
-- ADVANCED SEARCH FUNCTIONS
-- ===========================================

-- Update search vector for tags
CREATE OR REPLACE FUNCTION update_tag_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', 
    NEW.name || ' ' || COALESCE(NEW.description, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update search vector
CREATE TRIGGER trigger_update_tag_search_vector
  BEFORE INSERT OR UPDATE ON public.tags
  FOR EACH ROW EXECUTE FUNCTION update_tag_search_vector();

-- Smart tag search with fuzzy matching and ranking
CREATE OR REPLACE FUNCTION search_tags_ranked(
  search_query TEXT,
  limit_count INTEGER DEFAULT 20,
  offset_count INTEGER DEFAULT 0,
  category_context TEXT DEFAULT NULL
)
RETURNS TABLE(
  tag_id UUID,
  tag_name TEXT,
  tag_slug TEXT,
  tag_description TEXT,
  usage_count INTEGER,
  is_verified BOOLEAN,
  color TEXT,
  popularity_tier TEXT,
  search_rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.name,
    t.slug,
    t.description,
    t.usage_count,
    t.is_verified,
    t.color,
    t.popularity_tier,
    -- Advanced ranking algorithm
    (
      -- Exact match gets highest score
      CASE WHEN lower(t.name) = lower(search_query) THEN 2.0
      -- Starts with query gets high score  
      WHEN lower(t.name) LIKE lower(search_query) || '%' THEN 1.5
      -- Contains query gets medium score
      WHEN lower(t.name) LIKE '%' || lower(search_query) || '%' THEN 1.0
      -- Trigram similarity for fuzzy matching
      ELSE similarity(t.name, search_query) * 0.8
      END
      -- Boost verified tags
      * CASE WHEN t.is_verified THEN 1.3 ELSE 1.0 END
      -- Boost by popularity tier
      * CASE 
          WHEN t.popularity_tier = 'very_popular' THEN 1.4
          WHEN t.popularity_tier = 'popular' THEN 1.2
          WHEN t.popularity_tier = 'emerging' THEN 1.1
          ELSE 1.0
        END
      -- Boost recently used tags
      * CASE 
          WHEN t.last_used_at > NOW() - INTERVAL '7 days' THEN 1.2
          WHEN t.last_used_at > NOW() - INTERVAL '30 days' THEN 1.1
          ELSE 1.0
        END
      -- Usage count boost (logarithmic to prevent dominance)
      * (1.0 + LOG(1 + t.usage_count) * 0.05)
    ) as rank_score
  FROM public.tags t
  WHERE 
    -- Fast trigram search for fuzzy matching
    (t.name % search_query AND similarity(t.name, search_query) > 0.3)
    OR lower(t.name) LIKE '%' || lower(search_query) || '%'
    OR t.search_vector @@ plainto_tsquery('english', search_query)
    -- Category context filtering (if provided)
    OR (category_context IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.app_tags at2
      JOIN public.apps a ON at2.app_id = a.id
      JOIN public.categories c ON a.category_id = c.id
      WHERE at2.tag_id = t.id AND lower(c.slug) = lower(category_context)
    ))
  ORDER BY rank_score DESC, t.usage_count DESC, t.name ASC
  LIMIT limit_count OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;

-- Find similar tags for duplicate detection
CREATE OR REPLACE FUNCTION find_similar_tags(
  input_tag TEXT, 
  similarity_threshold REAL DEFAULT 0.7
)
RETURNS TABLE(
  tag_id UUID,
  tag_name TEXT,
  usage_count INTEGER,
  similarity_score REAL,
  is_verified BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.name,
    t.usage_count,
    similarity(t.name, input_tag) as sim_score,
    t.is_verified
  FROM public.tags t
  WHERE similarity(t.name, input_tag) > similarity_threshold
  ORDER BY sim_score DESC, t.usage_count DESC, t.is_verified DESC
  LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- ===========================================
-- MATERIALIZED VIEW FOR POPULAR TAGS
-- ===========================================

CREATE MATERIALIZED VIEW IF NOT EXISTS popular_tags_cache AS
SELECT 
  t.*,
  CASE 
    WHEN t.usage_count > 100 THEN 'very_popular'
    WHEN t.usage_count > 20 THEN 'popular' 
    WHEN t.usage_count > 5 THEN 'emerging'
    ELSE 'new'
  END as calculated_popularity_tier,
  -- Calculate recent usage for trending
  (
    SELECT COUNT(*) 
    FROM app_tags at 
    WHERE at.tag_id = t.id 
    AND at.created_at >= NOW() - INTERVAL '7 days'
  ) as recent_usage,
  -- Get associated categories
  ARRAY_AGG(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL) as associated_categories
FROM public.tags t
LEFT JOIN public.app_tags at ON t.id = at.tag_id
LEFT JOIN public.apps a ON at.app_id = a.id
LEFT JOIN public.categories c ON a.category_id = c.id
WHERE t.usage_count > 0
GROUP BY t.id, t.name, t.slug, t.description, t.color, t.usage_count, t.is_verified, t.created_by, t.search_vector, t.popularity_tier, t.last_used_at, t.created_at, t.updated_at
ORDER BY t.usage_count DESC, recent_usage DESC;

-- Index for the materialized view
CREATE INDEX IF NOT EXISTS idx_popular_tags_cache_usage ON popular_tags_cache (usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_popular_tags_cache_recent ON popular_tags_cache (recent_usage DESC);

-- ===========================================
-- CATEGORY HIERARCHY VIEW
-- ===========================================

CREATE OR REPLACE VIEW public.category_hierarchy AS
SELECT 
  c.id as category_id,
  c.name as category_name,
  c.slug as category_slug,
  c.icon as category_icon,
  c.color as category_color,
  c.app_count as category_app_count,
  s.id as subcategory_id,
  s.name as subcategory_name,
  s.slug as subcategory_slug,
  s.app_count as subcategory_app_count
FROM public.categories c
LEFT JOIN public.subcategories s ON c.id = s.category_id
WHERE c.active = true AND (s.id IS NULL OR s.active = true)
ORDER BY c.sort_order, s.sort_order;

-- ===========================================
-- AUTO-UPDATE TRIGGERS
-- ===========================================

-- Function to update category and tag counts
CREATE OR REPLACE FUNCTION update_category_and_tag_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle app category changes
  IF TG_TABLE_NAME = 'apps' THEN
    IF TG_OP = 'INSERT' THEN
      -- Increment category count
      UPDATE public.categories 
      SET app_count = app_count + 1 
      WHERE id = NEW.category_id;
      
      -- Increment subcategory count
      IF NEW.subcategory_id IS NOT NULL THEN
        UPDATE public.subcategories 
        SET app_count = app_count + 1 
        WHERE id = NEW.subcategory_id;
      END IF;
      
      RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
      -- Decrement category count
      UPDATE public.categories 
      SET app_count = app_count - 1 
      WHERE id = OLD.category_id;
      
      -- Decrement subcategory count
      IF OLD.subcategory_id IS NOT NULL THEN
        UPDATE public.subcategories 
        SET app_count = app_count - 1 
        WHERE id = OLD.subcategory_id;
      END IF;
      
      RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
      -- Handle category changes
      IF OLD.category_id IS DISTINCT FROM NEW.category_id THEN
        IF OLD.category_id IS NOT NULL THEN
          UPDATE public.categories 
          SET app_count = app_count - 1 
          WHERE id = OLD.category_id;
        END IF;
        
        IF NEW.category_id IS NOT NULL THEN
          UPDATE public.categories 
          SET app_count = app_count + 1 
          WHERE id = NEW.category_id;
        END IF;
      END IF;
      
      -- Handle subcategory changes
      IF OLD.subcategory_id IS DISTINCT FROM NEW.subcategory_id THEN
        IF OLD.subcategory_id IS NOT NULL THEN
          UPDATE public.subcategories 
          SET app_count = app_count - 1 
          WHERE id = OLD.subcategory_id;
        END IF;
        
        IF NEW.subcategory_id IS NOT NULL THEN
          UPDATE public.subcategories 
          SET app_count = app_count + 1 
          WHERE id = NEW.subcategory_id;
        END IF;
      END IF;
      
      RETURN NEW;
    END IF;
  END IF;

  -- Handle tag usage changes
  IF TG_TABLE_NAME = 'app_tags' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE public.tags 
      SET 
        usage_count = usage_count + 1,
        last_used_at = NOW(),
        popularity_tier = CASE 
          WHEN usage_count + 1 > 100 THEN 'very_popular'
          WHEN usage_count + 1 > 20 THEN 'popular'
          WHEN usage_count + 1 > 5 THEN 'emerging'
          ELSE 'new'
        END
      WHERE id = NEW.tag_id;
      RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE public.tags 
      SET 
        usage_count = GREATEST(0, usage_count - 1),
        popularity_tier = CASE 
          WHEN usage_count - 1 > 100 THEN 'very_popular'
          WHEN usage_count - 1 > 20 THEN 'popular'
          WHEN usage_count - 1 > 5 THEN 'emerging'
          ELSE 'new'
        END
      WHERE id = OLD.tag_id;
      RETURN OLD;
    END IF;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER trigger_update_category_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.apps
  FOR EACH ROW EXECUTE FUNCTION update_category_and_tag_counts();

CREATE TRIGGER trigger_update_tag_counts
  AFTER INSERT OR DELETE ON public.app_tags
  FOR EACH ROW EXECUTE FUNCTION update_category_and_tag_counts();

-- ===========================================
-- MAINTENANCE FUNCTIONS
-- ===========================================

-- Clean up unused tags
CREATE OR REPLACE FUNCTION cleanup_unused_tags()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete tags with 0 usage, not verified, and older than 30 days
  DELETE FROM public.tags 
  WHERE usage_count = 0 
    AND is_verified = false 
    AND created_at < NOW() - INTERVAL '30 days';
    
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Refresh materialized view
  REFRESH MATERIALIZED VIEW CONCURRENTLY popular_tags_cache;
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Refresh popular tags cache
CREATE OR REPLACE FUNCTION refresh_popular_tags_cache()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY popular_tags_cache;
END;
$$ LANGUAGE plpgsql;

-- ===========================================
-- ROW LEVEL SECURITY
-- ===========================================

-- Categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories are viewable by everyone" ON public.categories
  FOR SELECT USING (active = true);

CREATE POLICY "Only admins can modify categories" ON public.categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Subcategories
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Subcategories are viewable by everyone" ON public.subcategories
  FOR SELECT USING (active = true);

CREATE POLICY "Only admins can modify subcategories" ON public.subcategories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Tags
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tags are viewable by everyone" ON public.tags
  FOR SELECT USING (true);

CREATE POLICY "Users can create tags" ON public.tags
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own tags" ON public.tags
  FOR UPDATE USING (auth.uid() = created_by OR EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'moderator')
  ));

CREATE POLICY "Admins can modify any tag" ON public.tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Tag Clusters
ALTER TABLE public.tag_clusters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tag clusters are viewable by everyone" ON public.tag_clusters
  FOR SELECT USING (active = true);

CREATE POLICY "Only admins can modify tag clusters" ON public.tag_clusters
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Tag Cluster Members
ALTER TABLE public.tag_cluster_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tag cluster members are viewable by everyone" ON public.tag_cluster_members
  FOR SELECT USING (true);

CREATE POLICY "Only admins can modify tag cluster members" ON public.tag_cluster_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- App Tags
ALTER TABLE public.app_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "App tags are viewable by everyone" ON public.app_tags
  FOR SELECT USING (true);

CREATE POLICY "Users can tag apps they own" ON public.app_tags
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.apps 
      WHERE id = app_id AND creator_id = auth.uid()
    )
  );

CREATE POLICY "Users can remove tags from their apps" ON public.app_tags
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.apps 
      WHERE id = app_id AND creator_id = auth.uid()
    )
  );

-- ===========================================
-- SEED DATA - CATEGORIES
-- ===========================================

-- Insert the 12 main categories matching The Base App
INSERT INTO public.categories (name, slug, description, icon, color, sort_order) VALUES
('Games', 'games', 'Interactive games and entertainment applications', '🎮', '#EF4444', 1),
('Social', 'social', 'Social networking and communication platforms', '👥', '#3B82F6', 2),
('Finance', 'finance', 'Financial tools and DeFi applications', '💰', '#10B981', 3),
('Utilities', 'utilities', 'Practical tools and utility applications', '🛠️', '#6B7280', 4),
('Productivity', 'productivity', 'Tools to enhance productivity and workflow', '📊', '#8B5CF6', 5),
('Health', 'health', 'Health and wellness applications', '🏥', '#F59E0B', 6),
('News', 'news', 'News and information platforms', '📰', '#06B6D4', 7),
('Music', 'music', 'Music streaming and audio applications', '🎵', '#EC4899', 8),
('Shopping', 'shopping', 'E-commerce and shopping platforms', '🛒', '#84CC16', 9),
('Education', 'education', 'Educational tools and learning platforms', '🎓', '#F97316', 10),
('Entertainment', 'entertainment', 'Movies, TV shows, and entertainment content', '🎬', '#8B5CF6', 11),
('Art', 'art', 'Creative tools and digital art platforms', '🎨', '#EC4899', 12)
ON CONFLICT (slug) DO NOTHING;

-- ===========================================
-- SEED DATA - TAG CLUSTERS
-- ===========================================

INSERT INTO public.tag_clusters (name, description, color, icon, sort_order) VALUES
('Entertainment Genres', 'Movie, TV, and media genres', '#8B5CF6', '🎬', 1),
('Gaming Categories', 'Game genres and mechanics', '#EF4444', '🎮', 2),
('Technology Stack', 'Programming languages and frameworks', '#06B6D4', '💻', 3),
('Blockchain & Web3', 'Cryptocurrency and DeFi related tags', '#10B981', '⛓️', 4),
('Art & Design', 'Creative and design-related tags', '#EC4899', '🎨', 5),
('Business & Finance', 'Business tools and financial services', '#F59E0B', '💼', 6),
('Health & Wellness', 'Health, fitness, and wellness tags', '#22C55E', '🏥', 7),
('Education & Learning', 'Educational content and learning tools', '#F97316', '🎓', 8)
ON CONFLICT (name) DO NOTHING;

-- ===========================================
-- SEED DATA - SUBCATEGORIES
-- ===========================================

DO $$
DECLARE
  games_id UUID;
  entertainment_id UUID;
  finance_id UUID;
  social_id UUID;
  utilities_id UUID;
  productivity_id UUID;
  health_id UUID;
  art_id UUID;
BEGIN
  -- Get category IDs
  SELECT id INTO games_id FROM public.categories WHERE slug = 'games';
  SELECT id INTO entertainment_id FROM public.categories WHERE slug = 'entertainment';
  SELECT id INTO finance_id FROM public.categories WHERE slug = 'finance';
  SELECT id INTO social_id FROM public.categories WHERE slug = 'social';
  SELECT id INTO utilities_id FROM public.categories WHERE slug = 'utilities';
  SELECT id INTO productivity_id FROM public.categories WHERE slug = 'productivity';
  SELECT id INTO health_id FROM public.categories WHERE slug = 'health';
  SELECT id INTO art_id FROM public.categories WHERE slug = 'art';

  -- Insert subcategories for Games
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (games_id, 'Action Games', 'action-games', 'Fast-paced action and adventure games', 1),
  (games_id, 'Puzzle Games', 'puzzle-games', 'Brain teasers and puzzle challenges', 2),
  (games_id, 'Strategy Games', 'strategy-games', 'Strategic thinking and planning games', 3),
  (games_id, 'Casual Games', 'casual-games', 'Easy-to-play casual games', 4),
  (games_id, 'RPG Games', 'rpg-games', 'Role-playing games', 5),
  (games_id, 'Sports Games', 'sports-games', 'Sports and racing games', 6);

  -- Insert subcategories for Entertainment
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (entertainment_id, 'Movies', 'movies', 'Movie streaming and reviews', 1),
  (entertainment_id, 'TV Shows', 'tv-shows', 'Television series and episodes', 2),
  (entertainment_id, 'Streaming', 'streaming', 'Live streaming platforms', 3),
  (entertainment_id, 'Podcasts', 'podcasts', 'Audio podcasts and shows', 4),
  (entertainment_id, 'Videos', 'videos', 'Video content and platforms', 5);

  -- Insert subcategories for Finance
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (finance_id, 'DeFi', 'defi', 'Decentralized finance applications', 1),
  (finance_id, 'Trading', 'trading', 'Trading and exchange platforms', 2),
  (finance_id, 'Wallets', 'wallets', 'Cryptocurrency wallets', 3),
  (finance_id, 'Analytics', 'analytics', 'Financial analytics tools', 4),
  (finance_id, 'Banking', 'banking', 'Traditional banking services', 5),
  (finance_id, 'Payments', 'payments', 'Payment processing tools', 6);

  -- Insert subcategories for Social
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (social_id, 'Messaging', 'messaging', 'Chat and messaging apps', 1),
  (social_id, 'Community', 'community', 'Community and forum platforms', 2),
  (social_id, 'Dating', 'dating', 'Dating and relationship apps', 3),
  (social_id, 'Professional', 'professional', 'Professional networking', 4),
  (social_id, 'Content Creation', 'content-creation', 'Tools for creating social content', 5);

  -- Insert subcategories for Utilities
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (utilities_id, 'Developer Tools', 'developer-tools', 'Tools for developers', 1),
  (utilities_id, 'File Management', 'file-management', 'File organization tools', 2),
  (utilities_id, 'System Tools', 'system-tools', 'System utility applications', 3),
  (utilities_id, 'Converters', 'converters', 'Format conversion tools', 4),
  (utilities_id, 'Calculators', 'calculators', 'Calculator and computation tools', 5);

  -- Insert subcategories for Productivity
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (productivity_id, 'Task Management', 'task-management', 'Task and project management tools', 1),
  (productivity_id, 'Note Taking', 'note-taking', 'Note-taking and documentation apps', 2),
  (productivity_id, 'Time Tracking', 'time-tracking', 'Time management and tracking tools', 3),
  (productivity_id, 'Collaboration', 'collaboration', 'Team collaboration tools', 4),
  (productivity_id, 'Automation', 'automation', 'Workflow automation tools', 5);

  -- Insert subcategories for Health
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (health_id, 'Fitness', 'fitness', 'Fitness and exercise tracking', 1),
  (health_id, 'Mental Health', 'mental-health', 'Mental health and wellness apps', 2),
  (health_id, 'Nutrition', 'nutrition', 'Diet and nutrition tracking', 3),
  (health_id, 'Medical', 'medical', 'Medical and healthcare tools', 4);

  -- Insert subcategories for Art
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (art_id, 'Digital Art', 'digital-art', 'Digital art creation tools', 1),
  (art_id, 'NFT Platforms', 'nft-platforms', 'NFT creation and marketplace tools', 2),
  (art_id, 'Design Tools', 'design-tools', 'Graphic and UI design tools', 3),
  (art_id, 'Photography', 'photography', 'Photo editing and management', 4);

END $$;

-- ===========================================
-- SEED DATA - SMART TAGS
-- ===========================================

INSERT INTO public.tags (name, slug, color, is_verified, description) VALUES
-- Entertainment & Media tags
('Action', 'action', '#EF4444', true, 'Fast-paced action content'),
('Comedy', 'comedy', '#F59E0B', true, 'Humorous and funny content'),
('Drama', 'drama', '#8B5CF6', true, 'Dramatic storytelling'),
('Horror', 'horror', '#374151', true, 'Scary and suspenseful content'),
('Romance', 'romance', '#EC4899', true, 'Love and romantic stories'),
('Sci-Fi', 'sci-fi', '#06B6D4', true, 'Science fiction themes'),
('Thriller', 'thriller', '#DC2626', true, 'Thrilling and suspenseful'),
('Animation', 'animation', '#10B981', true, 'Animated content'),
('Documentary', 'documentary', '#84CC16', true, 'Factual documentary content'),

-- Gaming tags
('Multiplayer', 'multiplayer', '#10B981', true, 'Multiple player support'),
('Singleplayer', 'singleplayer', '#6B7280', true, 'Single player experience'),
('RPG', 'rpg', '#8B5CF6', true, 'Role-playing game mechanics'),
('Simulation', 'simulation', '#059669', true, 'Simulation gameplay'),
('Turn-Based', 'turn-based', '#7C3AED', true, 'Turn-based gameplay'),
('Real-Time', 'real-time', '#DC2626', true, 'Real-time gameplay'),
('Indie', 'indie', '#F97316', true, 'Independent game development'),
('Retro', 'retro', '#EAB308', true, 'Retro or vintage style'),

-- Blockchain & Crypto tags
('Bitcoin', 'bitcoin', '#F7931A', true, 'Bitcoin cryptocurrency'),
('Ethereum', 'ethereum', '#627EEA', true, 'Ethereum blockchain'),
('NFT', 'nft', '#FF6B6B', true, 'Non-fungible tokens'),
('Staking', 'staking', '#4ECDC4', true, 'Token staking mechanisms'),
('DeFi', 'defi', '#10B981', true, 'Decentralized finance'),
('Web3', 'web3', '#8B5CF6', true, 'Web3 and decentralized applications'),
('Smart Contracts', 'smart-contracts', '#06B6D4', true, 'Blockchain smart contracts'),
('DAO', 'dao', '#F59E0B', true, 'Decentralized autonomous organizations'),

-- Technology & Development tags
('Open Source', 'open-source', '#22C55E', true, 'Open source software'),
('AI Powered', 'ai-powered', '#8B5CF6', true, 'Artificial intelligence features'),
('Machine Learning', 'machine-learning', '#7C3AED', true, 'Machine learning capabilities'),
('No Code', 'no-code', '#F59E0B', true, 'No coding required'),
('API', 'api', '#3B82F6', true, 'Application programming interface'),
('React', 'react', '#61DAFB', true, 'React framework'),
('Next.js', 'nextjs', '#000000', true, 'Next.js framework'),
('TypeScript', 'typescript', '#3178C6', true, 'TypeScript language'),
('JavaScript', 'javascript', '#F7DF1E', true, 'JavaScript programming'),
('Python', 'python', '#3776AB', true, 'Python programming language'),

-- Business & Productivity tags
('Analytics', 'analytics', '#8B5CF6', true, 'Data analytics and insights'),
('Dashboard', 'dashboard', '#10B981', true, 'Dashboard interfaces'),
('Automation', 'automation', '#F59E0B', true, 'Process automation'),
('CRM', 'crm', '#EF4444', true, 'Customer relationship management'),
('E-commerce', 'ecommerce', '#84CC16', true, 'Electronic commerce'),
('Marketplace', 'marketplace', '#EC4899', true, 'Trading marketplace'),
('SaaS', 'saas', '#06B6D4', true, 'Software as a Service'),

-- Design & Creative tags
('UI/UX', 'ui-ux', '#EC4899', true, 'User interface and experience design'),
('Minimalist', 'minimalist', '#6B7280', true, 'Clean, minimal design'),
('Dark Mode', 'dark-mode', '#374151', true, 'Dark theme support'),
('Responsive', 'responsive', '#10B981', true, 'Responsive design'),
('Mobile First', 'mobile-first', '#3B82F6', true, 'Mobile-first design approach'),

-- Content & Media tags
('Video', 'video', '#EF4444', true, 'Video content'),
('Audio', 'audio', '#F59E0B', true, 'Audio content'),
('Podcast', 'podcast', '#8B5CF6', true, 'Podcast content'),
('Blog', 'blog', '#10B981', true, 'Blog and written content'),
('News', 'news', '#06B6D4', true, 'News and current events'),

-- Health & Wellness tags
('Fitness', 'fitness', '#22C55E', true, 'Physical fitness and exercise'),
('Mental Health', 'mental-health', '#8B5CF6', true, 'Mental health and wellness'),
('Meditation', 'meditation', '#7C3AED', true, 'Meditation and mindfulness'),
('Nutrition', 'nutrition', '#84CC16', true, 'Diet and nutrition'),

-- Education tags
('Learning', 'learning', '#F97316', true, 'Educational learning content'),
('Tutorial', 'tutorial', '#10B981', true, 'Tutorial and how-to content'),
('Course', 'course', '#3B82F6', true, 'Educational courses'),
('Certification', 'certification', '#EAB308', true, 'Professional certification'),

-- Quality & Status tags
('Premium', 'premium', '#F59E0B', true, 'Premium features or content'),
('Free', 'free', '#22C55E', true, 'Free to use'),
('Beta', 'beta', '#8B5CF6', true, 'Beta version software'),
('New', 'new', '#EF4444', true, 'Recently released'),
('Popular', 'popular', '#EC4899', true, 'Popular among users'),
('Trending', 'trending', '#F97316', true, 'Currently trending')

ON CONFLICT (slug) DO NOTHING;

-- ===========================================
-- LINK TAGS TO CLUSTERS
-- ===========================================

DO $$
DECLARE
  entertainment_cluster_id UUID;
  gaming_cluster_id UUID;
  blockchain_cluster_id UUID;
  tech_cluster_id UUID;
  business_cluster_id UUID;
  art_cluster_id UUID;
  health_cluster_id UUID;
  education_cluster_id UUID;
BEGIN
  -- Get cluster IDs
  SELECT id INTO entertainment_cluster_id FROM public.tag_clusters WHERE name = 'Entertainment Genres';
  SELECT id INTO gaming_cluster_id FROM public.tag_clusters WHERE name = 'Gaming Categories';  
  SELECT id INTO blockchain_cluster_id FROM public.tag_clusters WHERE name = 'Blockchain & Web3';
  SELECT id INTO tech_cluster_id FROM public.tag_clusters WHERE name = 'Technology Stack';
  SELECT id INTO business_cluster_id FROM public.tag_clusters WHERE name = 'Business & Finance';
  SELECT id INTO art_cluster_id FROM public.tag_clusters WHERE name = 'Art & Design';
  SELECT id INTO health_cluster_id FROM public.tag_clusters WHERE name = 'Health & Wellness';
  SELECT id INTO education_cluster_id FROM public.tag_clusters WHERE name = 'Education & Learning';

  -- Link entertainment tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT entertainment_cluster_id, t.id, 0.9
  FROM public.tags t 
  WHERE t.name IN ('Action', 'Comedy', 'Drama', 'Horror', 'Romance', 'Sci-Fi', 'Thriller', 'Animation', 'Documentary')
  ON CONFLICT DO NOTHING;

  -- Link gaming tags  
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT gaming_cluster_id, t.id, 0.95
  FROM public.tags t
  WHERE t.name IN ('Multiplayer', 'Singleplayer', 'RPG', 'Simulation', 'Turn-Based', 'Real-Time', 'Indie', 'Retro')
  ON CONFLICT DO NOTHING;

  -- Link blockchain tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)  
  SELECT blockchain_cluster_id, t.id, 1.0
  FROM public.tags t
  WHERE t.name IN ('Bitcoin', 'Ethereum', 'NFT', 'Staking', 'DeFi', 'Web3', 'Smart Contracts', 'DAO')
  ON CONFLICT DO NOTHING;

  -- Link technology tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT tech_cluster_id, t.id, 0.8
  FROM public.tags t
  WHERE t.name IN ('Open Source', 'AI Powered', 'Machine Learning', 'No Code', 'API', 'React', 'Next.js', 'TypeScript', 'JavaScript', 'Python')
  ON CONFLICT DO NOTHING;

  -- Link business tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT business_cluster_id, t.id, 0.85
  FROM public.tags t
  WHERE t.name IN ('Analytics', 'Dashboard', 'Automation', 'CRM', 'E-commerce', 'Marketplace', 'SaaS')
  ON CONFLICT DO NOTHING;

  -- Link art & design tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT art_cluster_id, t.id, 0.9
  FROM public.tags t
  WHERE t.name IN ('UI/UX', 'Minimalist', 'Dark Mode', 'Responsive', 'Mobile First')
  ON CONFLICT DO NOTHING;

  -- Link health tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT health_cluster_id, t.id, 0.95
  FROM public.tags t
  WHERE t.name IN ('Fitness', 'Mental Health', 'Meditation', 'Nutrition')
  ON CONFLICT DO NOTHING;

  -- Link education tags
  INSERT INTO public.tag_cluster_members (cluster_id, tag_id, relevance_score)
  SELECT education_cluster_id, t.id, 0.9
  FROM public.tags t
  WHERE t.name IN ('Learning', 'Tutorial', 'Course', 'Certification')
  ON CONFLICT DO NOTHING;

END $$;

-- ===========================================
-- MIGRATE EXISTING APPS
-- ===========================================

-- Update existing apps to use new category system
-- Map old TEXT category field to new category_id

UPDATE public.apps 
SET category_id = (
  CASE 
    WHEN category = 'gaming' THEN (SELECT id FROM public.categories WHERE slug = 'games')
    WHEN category = 'social' THEN (SELECT id FROM public.categories WHERE slug = 'social')
    WHEN category = 'defi' THEN (SELECT id FROM public.categories WHERE slug = 'finance')
    WHEN category = 'utility' THEN (SELECT id FROM public.categories WHERE slug = 'utilities')
    WHEN category = 'dao' THEN (SELECT id FROM public.categories WHERE slug = 'utilities')
    WHEN category = 'analytics' THEN (SELECT id FROM public.categories WHERE slug = 'productivity')
    WHEN category = 'trading' THEN (SELECT id FROM public.categories WHERE slug = 'finance')
    WHEN category = 'nft' THEN (SELECT id FROM public.categories WHERE slug = 'art')
    ELSE (SELECT id FROM public.categories WHERE slug = 'utilities')
  END
)
WHERE category_id IS NULL;

-- ===========================================
-- UPDATE TRIGGERS FOR NEW TABLES
-- ===========================================

-- Add updated_at trigger for new tables
CREATE TRIGGER update_categories_updated_at 
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subcategories_updated_at 
  BEFORE UPDATE ON public.subcategories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tags_updated_at 
  BEFORE UPDATE ON public.tags
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tag_clusters_updated_at 
  BEFORE UPDATE ON public.tag_clusters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- INITIAL MATERIALIZED VIEW POPULATION
-- ===========================================

-- Initial population of the materialized view
REFRESH MATERIALIZED VIEW popular_tags_cache;

-- ===========================================
-- PERFORMANCE & MONITORING
-- ===========================================

-- Create a view for monitoring tag system performance
CREATE OR REPLACE VIEW tag_system_stats AS
SELECT 
  'total_categories' as metric,
  COUNT(*)::TEXT as value,
  'Categories in the system' as description
FROM public.categories
UNION ALL
SELECT 
  'active_categories',
  COUNT(*)::TEXT,
  'Active categories'
FROM public.categories WHERE active = true
UNION ALL
SELECT 
  'total_subcategories',
  COUNT(*)::TEXT,
  'Total subcategories'
FROM public.subcategories
UNION ALL
SELECT 
  'total_tags',
  COUNT(*)::TEXT,
  'Total tags in system'
FROM public.tags
UNION ALL
SELECT 
  'active_tags',
  COUNT(*)::TEXT,
  'Tags with usage > 0'
FROM public.tags WHERE usage_count > 0
UNION ALL
SELECT 
  'verified_tags',
  COUNT(*)::TEXT,
  'Admin-verified tags'
FROM public.tags WHERE is_verified = true
UNION ALL
SELECT 
  'popular_tags',
  COUNT(*)::TEXT,
  'Popular/very popular tags'
FROM public.tags WHERE popularity_tier IN ('popular', 'very_popular')
UNION ALL
SELECT 
  'avg_tags_per_app',
  ROUND(AVG(tag_count), 2)::TEXT,
  'Average tags per app'
FROM (
  SELECT COUNT(*) as tag_count 
  FROM public.app_tags 
  GROUP BY app_id
) t
UNION ALL
SELECT 
  'tag_clusters',
  COUNT(*)::TEXT,
  'Total tag clusters'
FROM public.tag_clusters WHERE active = true;

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Verify the migration worked
DO $$
BEGIN
  RAISE NOTICE '=== MIGRATION VERIFICATION ===';
  RAISE NOTICE 'Categories created: %', (SELECT COUNT(*) FROM public.categories);
  RAISE NOTICE 'Subcategories created: %', (SELECT COUNT(*) FROM public.subcategories);
  RAISE NOTICE 'Tags created: %', (SELECT COUNT(*) FROM public.tags);
  RAISE NOTICE 'Tag clusters created: %', (SELECT COUNT(*) FROM public.tag_clusters);
  RAISE NOTICE 'Apps with category_id: %', (SELECT COUNT(*) FROM public.apps WHERE category_id IS NOT NULL);
  RAISE NOTICE 'Popular tags cached: %', (SELECT COUNT(*) FROM popular_tags_cache);
  
  -- Test fuzzy search
  RAISE NOTICE 'Testing fuzzy search for "bitcoim" (should find Bitcoin)...';
  IF EXISTS (SELECT 1 FROM search_tags_ranked('bitcoim', 5) WHERE tag_name ILIKE '%bitcoin%') THEN
    RAISE NOTICE '✓ Fuzzy search working correctly';
  ELSE
    RAISE NOTICE '✗ Fuzzy search may need adjustment';
  END IF;
  
  RAISE NOTICE '=== MIGRATION COMPLETE ===';
END $$;

-- ===========================================
-- END OF MIGRATION
-- ===========================================