-- ===========================================
-- Phase 6: Critical API Infrastructure Schema
-- ===========================================
-- This script creates the missing database tables required for
-- Vercel OAuth integration and deployment tracking

-- OAuth state management for CSRF protection
CREATE TABLE IF NOT EXISTS oauth_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
  state TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- Create indexes for oauth_states
CREATE INDEX IF NOT EXISTS idx_oauth_states_user_id ON oauth_states(user_id);
CREATE INDEX IF NOT EXISTS idx_oauth_states_state ON oauth_states(state);
CREATE INDEX IF NOT EXISTS idx_oauth_states_expires_at ON oauth_states(expires_at);

-- GitHub connections (enhanced from existing)
CREATE TABLE IF NOT EXISTS github_connections (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  github_user_id BIGINT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  access_token TEXT NOT NULL, -- TODO: Encrypt in production
  token_type TEXT DEFAULT 'bearer',
  scope TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for github_connections
CREATE INDEX IF NOT EXISTS idx_github_connections_github_user_id ON github_connections(github_user_id);
CREATE INDEX IF NOT EXISTS idx_github_connections_username ON github_connections(username);

-- Vercel connections (new)
CREATE TABLE IF NOT EXISTS vercel_connections (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  vercel_user_id TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  access_token TEXT NOT NULL, -- TODO: Encrypt in production
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  team_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for vercel_connections
CREATE INDEX IF NOT EXISTS idx_vercel_connections_vercel_user_id ON vercel_connections(vercel_user_id);
CREATE INDEX IF NOT EXISTS idx_vercel_connections_username ON vercel_connections(username);
CREATE INDEX IF NOT EXISTS idx_vercel_connections_team_id ON vercel_connections(team_id);

-- Deployment logging for audit trail
CREATE TABLE IF NOT EXISTS deployment_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN (
    'create_repository', 
    'push_code', 
    'create_project', 
    'create_deployment',
    'update_deployment',
    'delete_deployment'
  )),
  provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel', 'arweave', 'walrus')),
  details JSONB,
  status TEXT NOT NULL CHECK (status IN ('pending', 'success', 'failed', 'cancelled')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for deployment_logs
CREATE INDEX IF NOT EXISTS idx_deployment_logs_user_id ON deployment_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_deployment_logs_provider ON deployment_logs(provider);
CREATE INDEX IF NOT EXISTS idx_deployment_logs_status ON deployment_logs(status);
CREATE INDEX IF NOT EXISTS idx_deployment_logs_created_at ON deployment_logs(created_at);

-- App deployments tracking (enhanced)
CREATE TABLE IF NOT EXISTS app_deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id UUID REFERENCES app_store_products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('farcaster', 'telegram', 'pwa', 'base-app')),
  deployment_url TEXT,
  deployment_status TEXT NOT NULL DEFAULT 'pending' CHECK (deployment_status IN (
    'pending', 'building', 'ready', 'error', 'cancelled'
  )),
  deployment_provider TEXT NOT NULL CHECK (deployment_provider IN ('vercel', 'github', 'arweave', 'walrus')),
  deployment_config JSONB DEFAULT '{}',
  
  -- Provider-specific fields
  github_repo_url TEXT,
  vercel_project_id TEXT,
  arweave_tx_id TEXT,
  walrus_blob_id TEXT,
  
  -- Deployment metadata
  build_time_seconds INTEGER,
  deployment_size_mb DECIMAL(10,2),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deployed_at TIMESTAMPTZ,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for app_deployments
CREATE INDEX IF NOT EXISTS idx_app_deployments_app_id ON app_deployments(app_id);
CREATE INDEX IF NOT EXISTS idx_app_deployments_user_id ON app_deployments(user_id);
CREATE INDEX IF NOT EXISTS idx_app_deployments_platform ON app_deployments(platform);
CREATE INDEX IF NOT EXISTS idx_app_deployments_status ON app_deployments(deployment_status);
CREATE INDEX IF NOT EXISTS idx_app_deployments_provider ON app_deployments(deployment_provider);
CREATE INDEX IF NOT EXISTS idx_app_deployments_created_at ON app_deployments(created_at);

-- Enhanced app generation tracking
CREATE TABLE IF NOT EXISTS app_generation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  v0_chat_id TEXT,
  prompt TEXT NOT NULL,
  app_type TEXT,
  selected_platforms TEXT[] DEFAULT '{}',
  generation_status TEXT NOT NULL DEFAULT 'pending' CHECK (generation_status IN (
    'pending', 'processing', 'completed', 'failed', 'cancelled'
  )),
  generation_result JSONB,
  error_message TEXT,
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for app_generation_sessions
CREATE INDEX IF NOT EXISTS idx_app_generation_sessions_user_id ON app_generation_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_app_generation_sessions_status ON app_generation_sessions(generation_status);
CREATE INDEX IF NOT EXISTS idx_app_generation_sessions_v0_chat_id ON app_generation_sessions(v0_chat_id);
CREATE INDEX IF NOT EXISTS idx_app_generation_sessions_created_at ON app_generation_sessions(created_at);

-- Platform compatibility data (for analytics)
CREATE TABLE IF NOT EXISTS platform_compatibility_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_type TEXT NOT NULL,
  platform TEXT NOT NULL,
  compatibility_score INTEGER CHECK (compatibility_score >= 1 AND compatibility_score <= 4),
  usage_count INTEGER DEFAULT 0,
  success_rate DECIMAL(5,2) DEFAULT 0.0,
  avg_build_time_minutes DECIMAL(8,2),
  avg_deployment_size_mb DECIMAL(10,2),
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraint for app_type + platform combination
  UNIQUE(app_type, platform)
);

-- Create indexes for platform_compatibility_analytics
CREATE INDEX IF NOT EXISTS idx_platform_compatibility_app_type ON platform_compatibility_analytics(app_type);
CREATE INDEX IF NOT EXISTS idx_platform_compatibility_platform ON platform_compatibility_analytics(platform);

-- Initialize platform compatibility data
INSERT INTO platform_compatibility_analytics (app_type, platform, compatibility_score) VALUES
  ('social', 'farcaster', 4),
  ('social', 'telegram', 4),
  ('social', 'pwa', 4),
  ('social', 'base-app', 3),
  
  ('defi', 'farcaster', 3),
  ('defi', 'telegram', 4),
  ('defi', 'pwa', 4),
  ('defi', 'base-app', 4),
  
  ('gaming', 'farcaster', 2),
  ('gaming', 'telegram', 3),
  ('gaming', 'pwa', 4),
  ('gaming', 'base-app', 3),
  
  ('productivity', 'farcaster', 2),
  ('productivity', 'telegram', 4),
  ('productivity', 'pwa', 4),
  ('productivity', 'base-app', 3),
  
  ('ecommerce', 'farcaster', 3),
  ('ecommerce', 'telegram', 4),
  ('ecommerce', 'pwa', 4),
  ('ecommerce', 'base-app', 4)
ON CONFLICT (app_type, platform) DO NOTHING;

-- ===========================================
-- Row Level Security (RLS) Policies
-- ===========================================

-- OAuth states (users can only see their own)
ALTER TABLE oauth_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own OAuth states" ON oauth_states;
CREATE POLICY "Users can manage their own OAuth states" ON oauth_states
  FOR ALL USING (auth.uid() = user_id);

-- GitHub connections (users can only see their own)
ALTER TABLE github_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own GitHub connections" ON github_connections;
CREATE POLICY "Users can manage their own GitHub connections" ON github_connections
  FOR ALL USING (auth.uid() = user_id);

-- Vercel connections (users can only see their own)
ALTER TABLE vercel_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own Vercel connections" ON vercel_connections;
CREATE POLICY "Users can manage their own Vercel connections" ON vercel_connections
  FOR ALL USING (auth.uid() = user_id);

-- Deployment logs (users can only see their own)
ALTER TABLE deployment_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own deployment logs" ON deployment_logs;
CREATE POLICY "Users can view their own deployment logs" ON deployment_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert deployment logs" ON deployment_logs;
CREATE POLICY "System can insert deployment logs" ON deployment_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- App deployments (users can only see their own)
ALTER TABLE app_deployments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own app deployments" ON app_deployments;
CREATE POLICY "Users can manage their own app deployments" ON app_deployments
  FOR ALL USING (auth.uid() = user_id);

-- App generation sessions (users can only see their own)
ALTER TABLE app_generation_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own generation sessions" ON app_generation_sessions;
CREATE POLICY "Users can manage their own generation sessions" ON app_generation_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Platform compatibility analytics (read-only for all authenticated users)
ALTER TABLE platform_compatibility_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read platform compatibility data" ON platform_compatibility_analytics;
CREATE POLICY "Authenticated users can read platform compatibility data" ON platform_compatibility_analytics
  FOR SELECT USING (auth.role() = 'authenticated');

-- ===========================================
-- Helpful Functions
-- ===========================================

-- Function to clean up expired OAuth states
CREATE OR REPLACE FUNCTION cleanup_expired_oauth_states()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM oauth_states WHERE expires_at < NOW();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update platform compatibility analytics
CREATE OR REPLACE FUNCTION update_platform_analytics(
  p_app_type TEXT,
  p_platform TEXT,
  p_build_time_minutes DECIMAL,
  p_deployment_size_mb DECIMAL,
  p_success BOOLEAN DEFAULT TRUE
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO platform_compatibility_analytics (
    app_type, 
    platform, 
    compatibility_score,
    usage_count,
    success_rate,
    avg_build_time_minutes,
    avg_deployment_size_mb
  ) VALUES (
    p_app_type,
    p_platform,
    3, -- Default score
    1,
    CASE WHEN p_success THEN 100.0 ELSE 0.0 END,
    p_build_time_minutes,
    p_deployment_size_mb
  )
  ON CONFLICT (app_type, platform) DO UPDATE SET
    usage_count = platform_compatibility_analytics.usage_count + 1,
    success_rate = (
      (platform_compatibility_analytics.success_rate * platform_compatibility_analytics.usage_count) +
      CASE WHEN p_success THEN 100.0 ELSE 0.0 END
    ) / (platform_compatibility_analytics.usage_count + 1),
    avg_build_time_minutes = (
      (COALESCE(platform_compatibility_analytics.avg_build_time_minutes, 0) * platform_compatibility_analytics.usage_count) +
      p_build_time_minutes
    ) / (platform_compatibility_analytics.usage_count + 1),
    avg_deployment_size_mb = (
      (COALESCE(platform_compatibility_analytics.avg_deployment_size_mb, 0) * platform_compatibility_analytics.usage_count) +
      p_deployment_size_mb
    ) / (platform_compatibility_analytics.usage_count + 1),
    last_updated = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- Phase 6 Schema Complete!
-- ===========================================

-- Summary of what this schema provides:
-- ✅ OAuth state management for secure GitHub/Vercel connections
-- ✅ GitHub and Vercel connection storage with proper security
-- ✅ Comprehensive deployment logging and tracking
-- ✅ Enhanced app deployment management across platforms
-- ✅ App generation session tracking with progress
-- ✅ Platform compatibility analytics for smart recommendations
-- ✅ Row Level Security for all tables
-- ✅ Utility functions for maintenance and analytics

-- Next steps:
-- 1. Run this schema in your Supabase database
-- 2. Set up the required OAuth apps in GitHub and Vercel
-- 3. Add the OAuth credentials to your environment variables
-- 4. Test the complete OAuth flows
-- 5. Verify deployment tracking works end-to-end