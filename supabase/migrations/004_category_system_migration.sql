-- ===========================================
-- CATEGORY SYSTEM MIGRATION - Base App Store
-- ===========================================
-- This migration creates the comprehensive category system
-- matching The Base App with subcategories and tags
-- ===========================================

-- Enable UUID extension (should already exist)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
-- TAGS TABLE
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
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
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
-- INDEXES FOR PERFORMANCE
-- ===========================================

-- Categories
CREATE INDEX IF NOT EXISTS idx_categories_active ON public.categories(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON public.categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- Subcategories
CREATE INDEX IF NOT EXISTS idx_subcategories_category_id ON public.subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_subcategories_active ON public.subcategories(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_subcategories_sort_order ON public.subcategories(category_id, sort_order);

-- Tags
CREATE INDEX IF NOT EXISTS idx_tags_usage_count ON public.tags(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_tags_name ON public.tags(name);
CREATE INDEX IF NOT EXISTS idx_tags_slug ON public.tags(slug);
CREATE INDEX IF NOT EXISTS idx_tags_verified ON public.tags(is_verified) WHERE is_verified = true;

-- App Tags
CREATE INDEX IF NOT EXISTS idx_app_tags_app_id ON public.app_tags(app_id);
CREATE INDEX IF NOT EXISTS idx_app_tags_tag_id ON public.app_tags(tag_id);

-- Apps table indexes for new columns
CREATE INDEX IF NOT EXISTS idx_apps_category_id ON public.apps(category_id);
CREATE INDEX IF NOT EXISTS idx_apps_subcategory_id ON public.apps(subcategory_id);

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
      WHERE id = auth.uid() AND role = 'admin'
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
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Tags
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tags are viewable by everyone" ON public.tags
  FOR SELECT USING (true);

CREATE POLICY "Users can create tags" ON public.tags
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own tags" ON public.tags
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Admins can modify any tag" ON public.tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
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
-- TRIGGERS FOR AUTO-COUNTING
-- ===========================================

-- Function to update category app counts
CREATE OR REPLACE FUNCTION update_category_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Update category count
  IF TG_OP = 'INSERT' THEN
    UPDATE public.categories 
    SET app_count = app_count + 1 
    WHERE id = NEW.category_id;
    
    IF NEW.subcategory_id IS NOT NULL THEN
      UPDATE public.subcategories 
      SET app_count = app_count + 1 
      WHERE id = NEW.subcategory_id;
    END IF;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.categories 
    SET app_count = app_count - 1 
    WHERE id = OLD.category_id;
    
    IF OLD.subcategory_id IS NOT NULL THEN
      UPDATE public.subcategories 
      SET app_count = app_count - 1 
      WHERE id = OLD.subcategory_id;
    END IF;
    
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Handle category changes
    IF OLD.category_id != NEW.category_id THEN
      UPDATE public.categories 
      SET app_count = app_count - 1 
      WHERE id = OLD.category_id;
      
      UPDATE public.categories 
      SET app_count = app_count + 1 
      WHERE id = NEW.category_id;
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
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to update tag usage counts
CREATE OR REPLACE FUNCTION update_tag_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.tags 
    SET usage_count = usage_count + 1 
    WHERE id = NEW.tag_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.tags 
    SET usage_count = usage_count - 1 
    WHERE id = OLD.tag_id;
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER trigger_update_category_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.apps
  FOR EACH ROW EXECUTE FUNCTION update_category_counts();

CREATE TRIGGER trigger_update_tag_counts
  AFTER INSERT OR DELETE ON public.app_tags
  FOR EACH ROW EXECUTE FUNCTION update_tag_counts();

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
-- INSERT INITIAL CATEGORIES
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
-- INSERT SAMPLE SUBCATEGORIES
-- ===========================================

-- Get category IDs for subcategory insertion
DO $$
DECLARE
  games_id UUID;
  entertainment_id UUID;
  finance_id UUID;
  social_id UUID;
  utilities_id UUID;
BEGIN
  -- Get category IDs
  SELECT id INTO games_id FROM public.categories WHERE slug = 'games';
  SELECT id INTO entertainment_id FROM public.categories WHERE slug = 'entertainment';
  SELECT id INTO finance_id FROM public.categories WHERE slug = 'finance';
  SELECT id INTO social_id FROM public.categories WHERE slug = 'social';
  SELECT id INTO utilities_id FROM public.categories WHERE slug = 'utilities';

  -- Insert subcategories for Games
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (games_id, 'Action Games', 'action-games', 'Fast-paced action and adventure games', 1),
  (games_id, 'Puzzle Games', 'puzzle-games', 'Brain teasers and puzzle challenges', 2),
  (games_id, 'Strategy Games', 'strategy-games', 'Strategic thinking and planning games', 3),
  (games_id, 'Casual Games', 'casual-games', 'Easy-to-play casual games', 4);

  -- Insert subcategories for Entertainment
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (entertainment_id, 'Movies', 'movies', 'Movie streaming and reviews', 1),
  (entertainment_id, 'TV Shows', 'tv-shows', 'Television series and episodes', 2),
  (entertainment_id, 'Streaming', 'streaming', 'Live streaming platforms', 3),
  (entertainment_id, 'Podcasts', 'podcasts', 'Audio podcasts and shows', 4);

  -- Insert subcategories for Finance
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (finance_id, 'DeFi', 'defi', 'Decentralized finance applications', 1),
  (finance_id, 'Trading', 'trading', 'Trading and exchange platforms', 2),
  (finance_id, 'Wallets', 'wallets', 'Cryptocurrency wallets', 3),
  (finance_id, 'Analytics', 'analytics', 'Financial analytics tools', 4);

  -- Insert subcategories for Social
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (social_id, 'Messaging', 'messaging', 'Chat and messaging apps', 1),
  (social_id, 'Community', 'community', 'Community and forum platforms', 2),
  (social_id, 'Dating', 'dating', 'Dating and relationship apps', 3),
  (social_id, 'Professional', 'professional', 'Professional networking', 4);

  -- Insert subcategories for Utilities
  INSERT INTO public.subcategories (category_id, name, slug, description, sort_order) VALUES
  (utilities_id, 'Developer Tools', 'developer-tools', 'Tools for developers', 1),
  (utilities_id, 'File Management', 'file-management', 'File organization tools', 2),
  (utilities_id, 'System Tools', 'system-tools', 'System utility applications', 3),
  (utilities_id, 'Converters', 'converters', 'Format conversion tools', 4);

END $$;

-- ===========================================
-- INSERT SAMPLE TAGS
-- ===========================================

INSERT INTO public.tags (name, slug, color, is_verified) VALUES
-- Entertainment tags
('Action', 'action', '#EF4444', true),
('Comedy', 'comedy', '#F59E0B', true),
('Drama', 'drama', '#8B5CF6', true),
('Horror', 'horror', '#374151', true),
('Romance', 'romance', '#EC4899', true),
('Sci-Fi', 'sci-fi', '#06B6D4', true),
('Thriller', 'thriller', '#DC2626', true),
-- Gaming tags
('Multiplayer', 'multiplayer', '#10B981', true),
('Singleplayer', 'singleplayer', '#6B7280', true),
('RPG', 'rpg', '#8B5CF6', true),
('Simulation', 'simulation', '#059669', true),
-- Finance tags
('Bitcoin', 'bitcoin', '#F7931A', true),
('Ethereum', 'ethereum', '#627EEA', true),
('NFT', 'nft', '#FF6B6B', true),
('Staking', 'staking', '#4ECDC4', true),
-- Utility tags
('Open Source', 'open-source', '#22C55E', true),
('AI Powered', 'ai-powered', '#8B5CF6', true),
('No Code', 'no-code', '#F59E0B', true),
('API', 'api', '#3B82F6', true)
ON CONFLICT (slug) DO NOTHING;

-- ===========================================
-- MIGRATION FROM OLD CATEGORY SYSTEM
-- ===========================================

-- Update existing apps to use new category system
-- This maps the old TEXT category field to the new category_id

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
-- UPDATE UPDATED_AT TRIGGERS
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

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Verify the migration worked
DO $$
BEGIN
  RAISE NOTICE 'Categories created: %', (SELECT COUNT(*) FROM public.categories);
  RAISE NOTICE 'Subcategories created: %', (SELECT COUNT(*) FROM public.subcategories);
  RAISE NOTICE 'Tags created: %', (SELECT COUNT(*) FROM public.tags);
  RAISE NOTICE 'Apps with category_id: %', (SELECT COUNT(*) FROM public.apps WHERE category_id IS NOT NULL);
END $$;

-- ===========================================
-- END OF MIGRATION
-- ===========================================