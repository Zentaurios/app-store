-- ===========================================
-- VERIFY AND FIX AUTH ISSUES
-- ===========================================
-- Run this in your Supabase SQL Editor to fix all authentication issues

DO $$
BEGIN
    RAISE NOTICE '=== STARTING AUTH VERIFICATION AND FIXES ===';
END $$;

-- 1. Check and add missing creator columns
DO $$ 
BEGIN 
    -- Add is_creator column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'is_creator' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN is_creator BOOLEAN DEFAULT FALSE;
        RAISE NOTICE '✅ Added is_creator column';
    ELSE
        RAISE NOTICE '✅ is_creator column already exists';
    END IF;

    -- Add creator_bio column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_bio' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN creator_bio TEXT;
        RAISE NOTICE '✅ Added creator_bio column';
    ELSE
        RAISE NOTICE '✅ creator_bio column already exists';
    END IF;

    -- Add creator_portfolio_url column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_portfolio_url' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN creator_portfolio_url TEXT;
        RAISE NOTICE '✅ Added creator_portfolio_url column';
    ELSE
        RAISE NOTICE '✅ creator_portfolio_url column already exists';
    END IF;

    -- Add creator_activated_at column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_activated_at' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN creator_activated_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added creator_activated_at column';
    ELSE
        RAISE NOTICE '✅ creator_activated_at column already exists';
    END IF;
END $$;

-- 2. Create auth_nonces table if missing
CREATE TABLE IF NOT EXISTS public.auth_nonces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nonce TEXT NOT NULL UNIQUE,
  wallet_address TEXT NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  domain TEXT,
  chain_id INTEGER DEFAULT 8453,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create security_events table if missing
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  wallet_address TEXT,
  ip_address INET,
  user_agent TEXT,
  device_fingerprint TEXT,
  event_details JSONB DEFAULT '{}',
  session_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_is_creator ON public.profiles(is_creator) WHERE is_creator = true;
CREATE INDEX IF NOT EXISTS idx_profiles_creator_activated_at ON public.profiles(creator_activated_at);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_wallet_address ON public.auth_nonces(wallet_address);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_expires_at ON public.auth_nonces(expires_at);
CREATE INDEX IF NOT EXISTS idx_security_events_event_type ON public.security_events(event_type);

-- 5. Set up RLS policies
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "System only nonce access" ON public.auth_nonces;
DROP POLICY IF EXISTS "System only security events" ON public.security_events;

-- Create new policies
CREATE POLICY "System only nonce access" ON public.auth_nonces FOR ALL USING (false);
CREATE POLICY "System only security events" ON public.security_events FOR ALL USING (false);

-- 6. Create a function for safe profile creation
CREATE OR REPLACE FUNCTION create_profile_for_wallet(
    p_wallet_address TEXT,
    p_display_name TEXT DEFAULT NULL,
    p_username TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_user_id UUID;
    new_profile_id UUID;
BEGIN
    -- Create auth user first
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
    VALUES (
        gen_random_uuid(),
        p_wallet_address || '@base.app', -- Fake email for auth system
        crypt('siwe_auth', gen_salt('bf')), -- Dummy password
        NOW(),
        NOW(),
        NOW()
    )
    RETURNING id INTO new_user_id;
    
    -- Create profile
    INSERT INTO public.profiles (
        id,
        wallet_address,
        display_name,
        username,
        role,
        auth_type,
        is_creator,
        created_at,
        updated_at
    )
    VALUES (
        new_user_id,
        LOWER(p_wallet_address),
        COALESCE(p_display_name, p_wallet_address || '_user'),
        COALESCE(p_username, 'user_' || SUBSTRING(p_wallet_address FROM 3 FOR 6)),
        'user',
        'siwe',
        FALSE,
        NOW(),
        NOW()
    )
    RETURNING id INTO new_profile_id;
    
    RETURN new_profile_id;
EXCEPTION
    WHEN OTHERS THEN
        -- If user already exists, just return the existing profile ID
        SELECT id INTO new_profile_id 
        FROM public.profiles 
        WHERE wallet_address = LOWER(p_wallet_address);
        
        IF new_profile_id IS NOT NULL THEN
            RETURN new_profile_id;
        ELSE
            RAISE EXCEPTION 'Failed to create or find profile for wallet: %', p_wallet_address;
        END IF;
END;
$$;

-- 7. Final verification
DO $$
DECLARE
    creator_columns_count INTEGER;
    tables_count INTEGER;
BEGIN
    -- Check creator columns
    SELECT COUNT(*) INTO creator_columns_count
    FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND table_schema = 'public'
    AND column_name IN ('is_creator', 'creator_bio', 'creator_portfolio_url', 'creator_activated_at');
    
    -- Check tables
    SELECT COUNT(*) INTO tables_count
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    AND table_name IN ('profiles', 'auth_nonces', 'security_events');
    
    RAISE NOTICE '=== VERIFICATION RESULTS ===';
    RAISE NOTICE 'Creator columns: %/4 ✅', creator_columns_count;
    RAISE NOTICE 'Required tables: %/3 ✅', tables_count;
    
    IF creator_columns_count = 4 AND tables_count = 3 THEN
        RAISE NOTICE '🎉 ALL AUTH SETUP COMPLETE! Ready for creator activation.';
    ELSE
        RAISE WARNING '⚠️ Some setup incomplete. Check the logs above.';
    END IF;
    
    RAISE NOTICE '=== AUTH VERIFICATION COMPLETE ===';
END $$;
