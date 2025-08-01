-- ===========================================
-- ADD CREATOR COLUMNS TO PROFILES TABLE
-- ===========================================
-- Run this in your Supabase SQL Editor to add missing creator columns

-- Add creator-related columns to profiles table

-- Add is_creator column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'is_creator' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN is_creator BOOLEAN DEFAULT FALSE;
        
        RAISE NOTICE 'Added is_creator column to profiles table';
    ELSE
        RAISE NOTICE 'is_creator column already exists in profiles table';
    END IF;
END $$;

-- Add creator_bio column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_bio' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN creator_bio TEXT;
        
        RAISE NOTICE 'Added creator_bio column to profiles table';
    ELSE
        RAISE NOTICE 'creator_bio column already exists in profiles table';
    END IF;
END $$;

-- Add creator_portfolio_url column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_portfolio_url' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN creator_portfolio_url TEXT;
        
        RAISE NOTICE 'Added creator_portfolio_url column to profiles table';
    ELSE
        RAISE NOTICE 'creator_portfolio_url column already exists in profiles table';
    END IF;
END $$;

-- Add creator_github_username column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_github_username' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN creator_github_username TEXT;
        
        RAISE NOTICE 'Added creator_github_username column to profiles table';
    ELSE
        RAISE NOTICE 'creator_github_username column already exists in profiles table';
    END IF;
END $$;

-- Add creator_experience_level column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_experience_level' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN creator_experience_level TEXT 
        CHECK (creator_experience_level IN ('beginner', 'intermediate', 'advanced', 'expert'));
        
        RAISE NOTICE 'Added creator_experience_level column to profiles table';
    ELSE
        RAISE NOTICE 'creator_experience_level column already exists in profiles table';
    END IF;
END $$;

-- Add creator_activated_at column if missing
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'creator_activated_at' 
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN creator_activated_at TIMESTAMP WITH TIME ZONE;
        
        RAISE NOTICE 'Added creator_activated_at column to profiles table';
    ELSE
        RAISE NOTICE 'creator_activated_at column already exists in profiles table';
    END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_is_creator ON public.profiles(is_creator) WHERE is_creator = true;
CREATE INDEX IF NOT EXISTS idx_profiles_creator_activated_at ON public.profiles(creator_activated_at);

-- Update RLS policies to handle creator columns (optional, but good practice)
-- The existing policies should already cover these new columns

-- ===========================================
-- VERIFICATION
-- ===========================================

DO $$
DECLARE
    creator_columns_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO creator_columns_count
    FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND table_schema = 'public'
    AND column_name IN (
        'is_creator', 
        'creator_bio', 
        'creator_portfolio_url', 
        'creator_github_username', 
        'creator_experience_level', 
        'creator_activated_at'
    );
    
    RAISE NOTICE '=== CREATOR COLUMNS VERIFICATION ===';
    RAISE NOTICE 'Creator columns found in profiles table: %/6', creator_columns_count;
    
    IF creator_columns_count = 6 THEN
        RAISE NOTICE '✅ All creator columns successfully added!';
    ELSE
        RAISE WARNING '⚠️  Some creator columns may be missing. Expected 6, found %', creator_columns_count;
    END IF;
    
    RAISE NOTICE '=== MIGRATION COMPLETE ===';
END $$;
