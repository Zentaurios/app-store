-- ===========================================
-- FIX AUTH SCHEMA - ENSURE ALL COLUMNS EXIST
-- ===========================================
-- Run this in your Supabase SQL Editor to fix the auth schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- UPDATE PROFILES TABLE - ADD MISSING COLUMNS
-- ===========================================

-- Add auth_type column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'auth_type' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN auth_type TEXT DEFAULT 'siwe' 
        CHECK (auth_type IN ('siwe', 'oauth', 'legacy'));
        
        RAISE NOTICE 'Added auth_type column to profiles table';
    ELSE
        RAISE NOTICE 'auth_type column already exists in profiles table';
    END IF;
END $$;

-- Add security_level column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'security_level' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN security_level TEXT DEFAULT 'standard'
        CHECK (security_level IN ('basic', 'standard', 'enhanced', 'maximum'));
        
        RAISE NOTICE 'Added security_level column to profiles table';
    ELSE
        RAISE NOTICE 'security_level column already exists in profiles table';
    END IF;
END $$;

-- Add indexes if missing
CREATE INDEX IF NOT EXISTS idx_profiles_auth_type ON public.profiles(auth_type);
CREATE INDEX IF NOT EXISTS idx_profiles_security_level ON public.profiles(security_level);

-- Update existing profiles to have auth_type
UPDATE public.profiles 
SET auth_type = 'siwe', security_level = 'standard' 
WHERE auth_type IS NULL OR security_level IS NULL;

-- ===========================================
-- CREATE AUTH NONCES TABLE IF MISSING
-- ===========================================

CREATE TABLE IF NOT EXISTS public.auth_nonces (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nonce TEXT NOT NULL UNIQUE,
  wallet_address TEXT NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Metadata for debugging
  domain TEXT,
  chain_id INTEGER DEFAULT 8453, -- Base mainnet
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_auth_nonces_wallet_address ON public.auth_nonces(wallet_address);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_expires_at ON public.auth_nonces(expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_nonce ON public.auth_nonces(nonce);

-- Enable RLS
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only system can manage nonces
DROP POLICY IF EXISTS "System only nonce access" ON public.auth_nonces;
CREATE POLICY "System only nonce access" ON public.auth_nonces
  FOR ALL USING (false); -- Only service role can access

-- ===========================================
-- CREATE SECURITY EVENTS TABLE IF MISSING
-- ===========================================

CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  
  -- User identification
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  wallet_address TEXT,
  
  -- Request metadata
  ip_address INET,
  user_agent TEXT,
  device_fingerprint TEXT,
  
  -- Event details
  event_details JSONB DEFAULT '{}',
  session_id TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for security monitoring and queries
CREATE INDEX IF NOT EXISTS idx_security_events_event_type ON public.security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON public.security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON public.security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_wallet_address ON public.security_events(wallet_address);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON public.security_events(created_at DESC);

-- Enable RLS
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security events
DROP POLICY IF EXISTS "Admins can view all security events" ON public.security_events;
CREATE POLICY "Admins can view all security events" ON public.security_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

DROP POLICY IF EXISTS "Users can view their own security events" ON public.security_events;
CREATE POLICY "Users can view their own security events" ON public.security_events
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert security events" ON public.security_events;
CREATE POLICY "System can insert security events" ON public.security_events
  FOR INSERT WITH CHECK (true); -- Handled by service role

-- ===========================================
-- VERIFICATION
-- ===========================================

DO $$
BEGIN
  RAISE NOTICE '=== SCHEMA FIX VERIFICATION ===';
  RAISE NOTICE 'Profiles table columns updated: %', (
    SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name IN ('auth_type', 'security_level')
  );
  RAISE NOTICE 'Auth nonces table exists: %', (
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_name = 'auth_nonces'
    )
  );
  RAISE NOTICE 'Security events table exists: %', (
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_name = 'security_events'
    )
  );
  RAISE NOTICE '=== SCHEMA FIX COMPLETE ===';
END $$;
