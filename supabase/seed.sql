-- ===========================================
-- APP STORE DATABASE SCHEMA
-- ===========================================
-- Execute this in your Supabase SQL editor
-- For local development: http://127.0.0.1:54323/
-- ===========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- PROFILES TABLE
-- ===========================================
-- User profiles with wallet integration
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  wallet_address TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  website_url TEXT,
  twitter_handle TEXT,
  
  -- User role for access control
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator')),
  
  -- App creation stats
  total_apps_created INTEGER DEFAULT 0,
  total_revenue DECIMAL(20,8) DEFAULT 0,
  
  -- Reputation system
  reputation_score INTEGER DEFAULT 0,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'suspended')),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can delete their own profile" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- ===========================================
-- APPS TABLE  
-- ===========================================
-- Mini applications in the marketplace
CREATE TABLE IF NOT EXISTS public.apps (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  short_description TEXT,
  
  -- Creator info
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- App metadata
  category TEXT NOT NULL DEFAULT 'utility',
  tags TEXT[], -- Array of tags
  version TEXT DEFAULT '1.0.0',
  
  -- Pricing
  price_eth DECIMAL(20,8) DEFAULT 0, -- Price in ETH
  price_usd DECIMAL(10,2), -- Price in USD (for display)
  
  -- App content & storage
  app_code TEXT, -- v0-generated code
  app_bundle_hash TEXT, -- IPFS/Arweave hash
  preview_images TEXT[], -- Array of image URLs
  demo_url TEXT, -- Live demo URL
  
  -- Blockchain integration
  nft_contract_address TEXT,
  nft_token_id BIGINT,
  
  -- Platform features
  featured BOOLEAN DEFAULT FALSE,
  verified BOOLEAN DEFAULT FALSE,
  active BOOLEAN DEFAULT TRUE,
  
  -- Stats
  download_count INTEGER DEFAULT 0,
  rating_avg DECIMAL(3,2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  
  -- Deployment options
  supports_farcaster BOOLEAN DEFAULT TRUE,
  supports_telegram BOOLEAN DEFAULT TRUE,
  supports_pwa BOOLEAN DEFAULT TRUE,
  supports_arweave BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on apps
ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY;

-- RLS Policies for apps
CREATE POLICY "Published apps are viewable by everyone" ON public.apps
  FOR SELECT USING (active = true);

CREATE POLICY "Creators can view their own apps" ON public.apps
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Creators can insert apps" ON public.apps
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their own apps" ON public.apps
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Creators can delete their own apps" ON public.apps
  FOR DELETE USING (auth.uid() = creator_id);

-- ===========================================
-- APP PURCHASES TABLE
-- ===========================================
-- Track app purchases and NFT ownership
CREATE TABLE IF NOT EXISTS public.app_purchases (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  app_id UUID REFERENCES public.apps(id) ON DELETE CASCADE NOT NULL,
  buyer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Transaction details
  transaction_hash TEXT NOT NULL,
  price_paid_eth DECIMAL(20,8) NOT NULL,
  price_paid_usd DECIMAL(10,2),
  
  -- NFT details
  nft_token_id BIGINT,
  nft_contract_address TEXT,
  
  -- Purchase metadata
  purchase_method TEXT DEFAULT 'direct' CHECK (purchase_method IN ('direct', 'auction', 'offer')),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on app_purchases
ALTER TABLE public.app_purchases ENABLE ROW LEVEL SECURITY;

-- RLS Policies for app_purchases
CREATE POLICY "Users can view their own purchases" ON public.app_purchases
  FOR SELECT USING (auth.uid() = buyer_id);

CREATE POLICY "Creators can view purchases of their apps" ON public.app_purchases
  FOR SELECT USING (
    auth.uid() IN (SELECT creator_id FROM public.apps WHERE id = app_id)
  );

CREATE POLICY "System can insert purchases" ON public.app_purchases
  FOR INSERT WITH CHECK (true); -- Handled by backend logic

-- ===========================================
-- APP RATINGS TABLE
-- ===========================================
-- User ratings and reviews for apps
CREATE TABLE IF NOT EXISTS public.app_ratings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  app_id UUID REFERENCES public.apps(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  
  -- Only verified purchasers can rate
  verified_purchase BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint: one rating per user per app
  UNIQUE(app_id, user_id)
);

-- Enable Row Level Security on app_ratings
ALTER TABLE public.app_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for app_ratings
CREATE POLICY "Ratings are viewable by everyone" ON public.app_ratings
  FOR SELECT USING (true);

CREATE POLICY "Users can rate apps they purchased" ON public.app_ratings
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    verified_purchase = true AND
    EXISTS (
      SELECT 1 FROM public.app_purchases 
      WHERE buyer_id = auth.uid() AND app_id = app_ratings.app_id
    )
  );

CREATE POLICY "Users can update their own ratings" ON public.app_ratings
  FOR UPDATE USING (auth.uid() = user_id);

-- ===========================================
-- DEPLOYMENT CONFIGURATIONS TABLE
-- ===========================================
-- Store deployment configurations per user
CREATE TABLE IF NOT EXISTS public.deployment_configs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Vercel integration
  vercel_access_token TEXT,
  vercel_team_id TEXT,
  
  -- GitHub integration
  github_access_token TEXT,
  github_username TEXT,
  
  -- Wallet configurations
  arweave_wallet_address TEXT,
  
  -- Preferences
  auto_deploy_to_vercel BOOLEAN DEFAULT FALSE,
  auto_deploy_to_arweave BOOLEAN DEFAULT FALSE,
  default_domain_prefix TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on deployment_configs
ALTER TABLE public.deployment_configs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for deployment_configs
CREATE POLICY "Users can manage their own deployment configs" ON public.deployment_configs
  FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- INDEXES FOR PERFORMANCE
-- ===========================================

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_address ON public.profiles(wallet_address);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- Apps
CREATE INDEX IF NOT EXISTS idx_apps_creator_id ON public.apps(creator_id);
CREATE INDEX IF NOT EXISTS idx_apps_category ON public.apps(category);
CREATE INDEX IF NOT EXISTS idx_apps_featured ON public.apps(featured) WHERE featured = true;
CREATE INDEX IF NOT EXISTS idx_apps_active ON public.apps(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_apps_created_at ON public.apps(created_at DESC);

-- App Purchases
CREATE INDEX IF NOT EXISTS idx_app_purchases_buyer_id ON public.app_purchases(buyer_id);
CREATE INDEX IF NOT EXISTS idx_app_purchases_app_id ON public.app_purchases(app_id);
CREATE INDEX IF NOT EXISTS idx_app_purchases_transaction_hash ON public.app_purchases(transaction_hash);

-- App Ratings
CREATE INDEX IF NOT EXISTS idx_app_ratings_app_id ON public.app_ratings(app_id);
CREATE INDEX IF NOT EXISTS idx_app_ratings_user_id ON public.app_ratings(user_id);

-- ===========================================
-- FUNCTIONS FOR AUTOMATIC UPDATES
-- ===========================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_apps_updated_at BEFORE UPDATE ON public.apps
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_app_ratings_updated_at BEFORE UPDATE ON public.app_ratings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deployment_configs_updated_at BEFORE UPDATE ON public.deployment_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- SECURITY AUDIT LOG
-- ===========================================
-- Track sensitive operations for security monitoring
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  ip_address INET,
  user_agent TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Only system can insert audit logs
ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "System only audit log access" ON public.security_audit_log
  FOR ALL USING (false); -- Only service role can access

-- ===========================================
-- INITIAL DATA
-- ===========================================

-- Sample data will be added after user creation
-- No initial apps data due to foreign key constraints

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================
-- Run these to verify setup

-- Check table permissions
SELECT schemaname, tablename, tableowner FROM pg_tables WHERE schemaname = 'public';

-- Check RLS is enabled
SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true;

-- Check policies exist
SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public';

-- ===========================================
-- END OF SCHEMA
-- ===========================================