-- Add OAuth connections table for GitHub/Vercel integration
-- Run this migration after setting up OAuth apps

-- OAuth connections for external services
CREATE TABLE IF NOT EXISTS oauth_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel', 'arweave')),
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    username TEXT,
    email TEXT,
    avatar_url TEXT,
    external_id TEXT,
    scopes TEXT,
    expires_at TIMESTAMPTZ,
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, provider)
);

-- Deployment tracking
CREATE TABLE IF NOT EXISTS deployments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('vercel', 'arweave', 'walrus', 'netlify')),
    repository_url TEXT,
    deployment_url TEXT,
    preview_url TEXT,
    build_id TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'building', 'success', 'failed', 'cancelled')),
    build_logs TEXT,
    error_message TEXT,
    environment TEXT DEFAULT 'production' CHECK (environment IN ('production', 'preview', 'development')),
    branch TEXT DEFAULT 'main',
    commit_sha TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    UNIQUE(app_id, provider, environment)
);

-- App installations and marketplace
CREATE TABLE IF NOT EXISTS app_installations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    installation_url TEXT,
    deployment_id UUID REFERENCES deployments(id) ON DELETE SET NULL,
    payment_amount DECIMAL(10,2) DEFAULT 0.00,
    payment_token TEXT DEFAULT 'ETH',
    payment_tx_hash TEXT,
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
    license_type TEXT DEFAULT 'personal' CHECK (license_type IN ('personal', 'commercial', 'enterprise')),
    installed_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    UNIQUE(app_id, user_id)
);

-- App analytics and usage tracking
CREATE TABLE IF NOT EXISTS app_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('view', 'install', 'deploy', 'clone', 'star', 'share')),
    event_data JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    referrer TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- App reviews and ratings
CREATE TABLE IF NOT EXISTS app_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    content TEXT,
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(app_id, user_id)
);

-- App collections (featured, trending, etc.)
CREATE TABLE IF NOT EXISTS app_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    slug TEXT UNIQUE NOT NULL,
    is_featured BOOLEAN DEFAULT FALSE,
    sort_order INTEGER DEFAULT 0,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Many-to-many relationship for apps in collections
CREATE TABLE IF NOT EXISTS app_collection_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID REFERENCES app_collections(id) ON DELETE CASCADE,
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(collection_id, app_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_oauth_connections_user_provider ON oauth_connections(user_id, provider);
CREATE INDEX IF NOT EXISTS idx_deployments_app_status ON deployments(app_id, status);
CREATE INDEX IF NOT EXISTS idx_deployments_user_created ON deployments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_installations_user ON app_installations(user_id);
CREATE INDEX IF NOT EXISTS idx_app_installations_app ON app_installations(app_id);
CREATE INDEX IF NOT EXISTS idx_app_analytics_app_created ON app_analytics(app_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_analytics_event_type ON app_analytics(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_reviews_app_rating ON app_reviews(app_id, rating DESC);
CREATE INDEX IF NOT EXISTS idx_app_collection_items_collection ON app_collection_items(collection_id, sort_order);

-- Row Level Security policies
ALTER TABLE oauth_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_installations ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_collection_items ENABLE ROW LEVEL SECURITY;

-- OAuth connections - users can only see their own
CREATE POLICY "Users can view their own OAuth connections" ON oauth_connections
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own OAuth connections" ON oauth_connections
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own OAuth connections" ON oauth_connections
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own OAuth connections" ON oauth_connections
    FOR DELETE USING (auth.uid() = user_id);

-- Deployments - users can see their own deployments and public app deployments
CREATE POLICY "Users can view their own deployments" ON deployments
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view deployments of their apps" ON deployments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM apps 
            WHERE apps.id = deployments.app_id 
            AND apps.creator_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert deployments for their apps" ON deployments
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM apps 
            WHERE apps.id = deployments.app_id 
            AND apps.creator_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own deployments" ON deployments
    FOR UPDATE USING (auth.uid() = user_id);

-- App installations - users can see their own installations
CREATE POLICY "Users can view their own installations" ON app_installations
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "App creators can view installations of their apps" ON app_installations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM apps 
            WHERE apps.id = app_installations.app_id 
            AND apps.creator_id = auth.uid()
        )
    );

CREATE POLICY "Users can install apps" ON app_installations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own installations" ON app_installations
    FOR UPDATE USING (auth.uid() = user_id);

-- App analytics - read-only for app creators, insert for everyone
CREATE POLICY "App creators can view analytics for their apps" ON app_analytics
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM apps 
            WHERE apps.id = app_analytics.app_id 
            AND apps.creator_id = auth.uid()
        )
    );

CREATE POLICY "Anyone can insert analytics events" ON app_analytics
    FOR INSERT WITH CHECK (true);

-- App reviews - users can manage their own reviews, everyone can read
CREATE POLICY "Anyone can view reviews" ON app_reviews
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own reviews" ON app_reviews
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews" ON app_reviews
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reviews" ON app_reviews
    FOR DELETE USING (auth.uid() = user_id);

-- App collections - public read, admin write
CREATE POLICY "Anyone can view collections" ON app_collections
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view collection items" ON app_collection_items
    FOR SELECT USING (true);

-- Helper functions
CREATE OR REPLACE FUNCTION get_user_oauth_connection(user_uuid UUID, provider_name TEXT)
RETURNS TABLE (
    access_token TEXT,
    username TEXT,
    email TEXT,
    connected_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        oc.access_token,
        oc.username,
        oc.email,
        oc.connected_at
    FROM oauth_connections oc
    WHERE oc.user_id = user_uuid 
    AND oc.provider = provider_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update apps table to track deployment status
ALTER TABLE apps ADD COLUMN IF NOT EXISTS deployment_status TEXT DEFAULT 'none' CHECK (deployment_status IN ('none', 'pending', 'deployed', 'failed'));
ALTER TABLE apps ADD COLUMN IF NOT EXISTS primary_deployment_url TEXT;
ALTER TABLE apps ADD COLUMN IF NOT EXISTS repository_url TEXT;

-- Update the updated_at timestamp function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at columns
DROP TRIGGER IF EXISTS update_oauth_connections_updated_at ON oauth_connections;
CREATE TRIGGER update_oauth_connections_updated_at
    BEFORE UPDATE ON oauth_connections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_reviews_updated_at ON app_reviews;
CREATE TRIGGER update_app_reviews_updated_at
    BEFORE UPDATE ON app_reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_collections_updated_at ON app_collections;
CREATE TRIGGER update_app_collections_updated_at
    BEFORE UPDATE ON app_collections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Sample data for collections
INSERT INTO app_collections (name, description, slug, is_featured, sort_order) VALUES
('Featured Apps', 'Hand-picked apps showcasing the best of Base ecosystem', 'featured', true, 1),
('Trending Now', 'Apps gaining popularity in the community', 'trending', false, 2),
('DeFi Applications', 'Decentralized finance apps built on Base', 'defi', false, 3),
('Gaming & NFTs', 'Games and NFT applications', 'gaming-nfts', false, 4),
('Developer Tools', 'Tools and utilities for developers', 'dev-tools', false, 5)
ON CONFLICT (slug) DO NOTHING;

COMMENT ON TABLE oauth_connections IS 'OAuth connections for external services like GitHub and Vercel';
COMMENT ON TABLE deployments IS 'Deployment history and status for applications';
COMMENT ON TABLE app_installations IS 'User installations and purchases of applications';
COMMENT ON TABLE app_analytics IS 'Analytics and usage tracking for applications';
COMMENT ON TABLE app_reviews IS 'User reviews and ratings for applications';
COMMENT ON TABLE app_collections IS 'Curated collections of applications';
COMMENT ON TABLE app_collection_items IS 'Apps included in collections';
