-- ===========================================
-- FIX: Foreign Key Constraint Error
-- ===========================================

-- Step 1: Check existing foreign key constraints
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    tc.constraint_type,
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
    AND tc.table_name = 'profiles';

-- Step 2: Drop the problematic foreign key constraint
-- This allows profiles to use custom UUIDs instead of auth.users IDs
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS fk_profiles_users;

-- Step 3: Ensure the profiles table has the right structure
-- Make sure id is the primary key and not a foreign key
ALTER TABLE public.profiles 
ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- Step 4: Add auth_type column if missing
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS auth_type TEXT DEFAULT 'siwe';

-- Step 5: Create simple RLS policies (no foreign key dependencies)
DROP POLICY IF EXISTS "Allow profile creation" ON public.profiles;
DROP POLICY IF EXISTS "Allow profile reading" ON public.profiles;
DROP POLICY IF EXISTS "Allow profile updates" ON public.profiles;

CREATE POLICY "Allow profile creation" ON public.profiles 
FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow profile reading" ON public.profiles 
FOR SELECT USING (true);

CREATE POLICY "Allow profile updates" ON public.profiles 
FOR UPDATE USING (true) WITH CHECK (true);

-- Step 6: Verify the fix
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;
