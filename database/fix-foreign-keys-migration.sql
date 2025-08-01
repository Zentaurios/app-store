-- ===========================================
-- FIX FOREIGN KEY CONSTRAINT FOR SIWE AUTH
-- ===========================================
-- Execute this in your Supabase SQL editor
-- This fixes the creator_id foreign key to reference profiles instead of auth.users

-- Step 1: Drop the existing foreign key constraint on apps table
ALTER TABLE public.apps 
DROP CONSTRAINT IF EXISTS apps_creator_id_fkey;

-- Step 2: Add new foreign key constraint referencing profiles table
ALTER TABLE public.apps 
ADD CONSTRAINT apps_creator_id_fkey 
FOREIGN KEY (creator_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Step 3: Fix other tables that might have the same issue

-- App purchases table
ALTER TABLE public.app_purchases 
DROP CONSTRAINT IF EXISTS app_purchases_buyer_id_fkey;

ALTER TABLE public.app_purchases 
ADD CONSTRAINT app_purchases_buyer_id_fkey 
FOREIGN KEY (buyer_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- App ratings table  
ALTER TABLE public.app_ratings 
DROP CONSTRAINT IF EXISTS app_ratings_user_id_fkey;

ALTER TABLE public.app_ratings 
ADD CONSTRAINT app_ratings_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Deployment configs table
ALTER TABLE public.deployment_configs 
DROP CONSTRAINT IF EXISTS deployment_configs_user_id_fkey;

ALTER TABLE public.deployment_configs 
ADD CONSTRAINT deployment_configs_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Step 4: Update the profiles table to remove auth.users reference
-- Since we're using SIWE auth, profiles.id should be the primary key without referencing auth.users

-- First, drop the existing foreign key constraint on profiles
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- The profiles.id will remain as UUID PRIMARY KEY but won't reference auth.users
-- This allows SIWE authentication to create profiles with custom UUIDs

-- Step 5: Update RLS policies to use profiles.id instead of auth.uid()
-- Note: auth.uid() won't work with SIWE, so we need custom RLS policies

-- We'll need to create a custom function to get current user ID from JWT
CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS UUID AS $$
DECLARE
  user_id UUID;
BEGIN
  -- Extract user ID from JWT token in custom header or session
  -- This should match how your SIWE authentication sets the user context
  SELECT current_setting('request.jwt.claims', true)::json->>'sub' INTO user_id;
  RETURN user_id::UUID;
EXCEPTION 
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.current_user_id() TO authenticated, anon;

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Check foreign key constraints
SELECT 
  tc.constraint_name, 
  tc.table_name, 
  kcu.column_name, 
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('apps', 'app_purchases', 'app_ratings', 'deployment_configs', 'profiles')
ORDER BY tc.table_name, tc.constraint_name;

-- Test that profiles can be found
SELECT id, wallet_address, is_creator 
FROM public.profiles 
WHERE is_creator = true 
LIMIT 5;

-- ===========================================
-- END OF MIGRATION  
-- ===========================================
