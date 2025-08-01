-- ===========================================
-- SIMPLIFIED CREATOR SYSTEM - FIXED MIGRATION
-- ===========================================
-- Execute this in your Supabase SQL editor

-- First, let's check what constraints exist and drop the role constraint safely
DO $$ 
BEGIN
    -- Drop existing role constraint if it exists (handle different possible names)
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name LIKE '%role%' 
        AND table_name = 'profiles' 
        AND table_schema = 'public'
    ) THEN
        EXECUTE (
            SELECT 'ALTER TABLE public.profiles DROP CONSTRAINT ' || constraint_name || ';'
            FROM information_schema.table_constraints 
            WHERE constraint_name LIKE '%role%' 
            AND table_name = 'profiles' 
            AND table_schema = 'public'
            LIMIT 1
        );
    END IF;
END $$;

-- Add creator fields to all profiles (nullable/optional)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_creator BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS creator_bio TEXT,
ADD COLUMN IF NOT EXISTS creator_portfolio_url TEXT,
ADD COLUMN IF NOT EXISTS creator_github_username TEXT,
ADD COLUMN IF NOT EXISTS creator_experience_level TEXT,
ADD COLUMN IF NOT EXISTS creator_activated_at TIMESTAMP WITH TIME ZONE;

-- Add the experience level constraint separately
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_creator_experience_check 
CHECK (creator_experience_level IS NULL OR creator_experience_level IN ('beginner', 'intermediate', 'advanced', 'expert'));

-- Add the updated role constraint that includes 'creator'
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_role_updated_check 
CHECK (role IN ('user', 'creator', 'admin', 'moderator'));

-- Simple function to check if user is creator
CREATE OR REPLACE FUNCTION public.is_creator(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND is_creator = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.is_creator(UUID) TO authenticated;

-- Update RLS policies for creator-specific access
-- Apps table: only creators can create apps
DROP POLICY IF EXISTS "Creators can insert apps" ON public.apps;
CREATE POLICY "Creators can insert apps" ON public.apps
  FOR INSERT WITH CHECK (
    auth.uid() = creator_id AND 
    public.is_creator(auth.uid()) = true
  );

-- Apps table: only creators can update their apps
DROP POLICY IF EXISTS "Creators can update their own apps" ON public.apps;
CREATE POLICY "Creators can update their own apps" ON public.apps
  FOR UPDATE USING (
    auth.uid() = creator_id AND 
    public.is_creator(auth.uid()) = true
  );

-- Apps table: only creators can delete their apps  
DROP POLICY IF EXISTS "Creators can delete their own apps" ON public.apps;
CREATE POLICY "Creators can delete their own apps" ON public.apps
  FOR DELETE USING (
    auth.uid() = creator_id AND 
    public.is_creator(auth.uid()) = true
  );

-- Create index for is_creator lookups
CREATE INDEX IF NOT EXISTS idx_profiles_is_creator ON public.profiles(is_creator) WHERE is_creator = true;

-- Function to activate creator status (users can call this themselves)
CREATE OR REPLACE FUNCTION public.activate_creator_status(
  creator_bio_input TEXT,
  portfolio_url_input TEXT DEFAULT NULL,
  github_username_input TEXT DEFAULT NULL,
  experience_level_input TEXT DEFAULT 'beginner'
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Validate inputs
  IF creator_bio_input IS NULL OR LENGTH(TRIM(creator_bio_input)) < 10 THEN
    RAISE EXCEPTION 'Bio must be at least 10 characters';
  END IF;
  
  -- Validate experience level
  IF experience_level_input NOT IN ('beginner', 'intermediate', 'advanced', 'expert') THEN
    RAISE EXCEPTION 'Invalid experience level';
  END IF;
  
  -- Update user profile to creator
  UPDATE public.profiles
  SET 
    is_creator = true,
    creator_bio = TRIM(creator_bio_input),
    creator_portfolio_url = CASE WHEN TRIM(portfolio_url_input) = '' THEN NULL ELSE TRIM(portfolio_url_input) END,
    creator_github_username = CASE WHEN TRIM(github_username_input) = '' THEN NULL ELSE TRIM(github_username_input) END,
    creator_experience_level = experience_level_input,
    creator_activated_at = NOW(),
    updated_at = NOW()
  WHERE id = auth.uid();
  
  -- Return true if update was successful
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.activate_creator_status(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Function to deactivate creator status (if user wants to revert)
CREATE OR REPLACE FUNCTION public.deactivate_creator_status()
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE public.profiles
  SET 
    is_creator = false,
    updated_at = NOW()
  WHERE id = auth.uid();
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.deactivate_creator_status() TO authenticated;

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Check new columns were added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
AND (column_name LIKE 'creator%' OR column_name = 'is_creator')
ORDER BY column_name;

-- Check constraints
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
ORDER BY constraint_name;

-- Test creator functions exist
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname IN ('is_creator', 'activate_creator_status', 'deactivate_creator_status');

-- ===========================================
-- END OF MIGRATION  
-- ===========================================
