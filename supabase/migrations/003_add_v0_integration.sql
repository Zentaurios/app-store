-- Add v0 integration columns to apps table
ALTER TABLE apps 
ADD COLUMN IF NOT EXISTS v0_chat_id TEXT,
ADD COLUMN IF NOT EXISTS v0_version_id TEXT,
ADD COLUMN IF NOT EXISTS v0_project_id TEXT,
ADD COLUMN IF NOT EXISTS demo_url TEXT,
ADD COLUMN IF NOT EXISTS vercel_deployment_id TEXT,
ADD COLUMN IF NOT EXISTS generation_prompt TEXT,
ADD COLUMN IF NOT EXISTS platform_type TEXT CHECK (platform_type IN ('base-app', 'farcaster', 'telegram', 'pwa')),
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'generating', 'completed', 'failed', 'deployed'));

-- Create v0_projects table for tracking v0 projects per user/platform
CREATE TABLE IF NOT EXISTS v0_projects (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('base-app', 'farcaster', 'telegram', 'pwa')),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(creator_id, platform)
);

-- Add RLS policies for v0_projects
ALTER TABLE v0_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own v0 projects" ON v0_projects
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Users can create their own v0 projects" ON v0_projects
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update their own v0 projects" ON v0_projects
  FOR UPDATE USING (auth.uid() = creator_id);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_apps_v0_chat_id ON apps(v0_chat_id);
CREATE INDEX IF NOT EXISTS idx_apps_platform_type ON apps(platform_type);
CREATE INDEX IF NOT EXISTS idx_apps_status ON apps(status);
CREATE INDEX IF NOT EXISTS idx_v0_projects_creator_platform ON v0_projects(creator_id, platform);

-- Update apps RLS to include new columns
DROP POLICY IF EXISTS "Users can view apps" ON apps;
CREATE POLICY "Users can view apps" ON apps
  FOR SELECT USING (
    NOT featured OR 
    auth.uid() = creator_id OR 
    featured = true
  );
