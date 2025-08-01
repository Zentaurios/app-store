-- ===========================================
-- CREATOR ROLE MIGRATION FOR TWO-TIER AUTH
-- ===========================================
-- Execute this in your Supabase SQL editor

-- Add 'creator' to the role enum
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('user', 'creator', 'admin', 'moderator'));

-- Add creator-specific fields
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS creator_status TEXT DEFAULT 'pending' CHECK (creator_status IN ('pending', 'approved', 'suspended')),
ADD COLUMN IF NOT EXISTS creator_application_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS creator_approved_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS creator_bio TEXT,
ADD COLUMN IF NOT EXISTS creator_portfolio_url TEXT,
ADD COLUMN IF NOT EXISTS creator_github_username TEXT,
ADD COLUMN IF NOT EXISTS creator_experience_level TEXT CHECK (creator_experience_level IN ('beginner', 'intermediate', 'advanced', 'expert'));

-- Create function to check if user is creator
CREATE OR REPLACE FUNCTION public.is_creator(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id 
    AND role IN ('creator', 'admin') 
    AND creator_status = 'approved'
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

-- Create creator applications table for approval workflow
CREATE TABLE IF NOT EXISTS public.creator_applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Application details
  motivation TEXT NOT NULL,
  experience_description TEXT NOT NULL,
  portfolio_url TEXT,
  github_username TEXT,
  experience_level TEXT NOT NULL CHECK (experience_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  
  -- Review process
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- One application per user at a time
  UNIQUE(user_id)
);

-- Enable RLS on creator applications
ALTER TABLE public.creator_applications ENABLE ROW LEVEL SECURITY;

-- RLS policies for creator applications
CREATE POLICY "Users can view their own application" ON public.creator_applications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own application" ON public.creator_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their pending application" ON public.creator_applications
  FOR UPDATE USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admins can view all applications" ON public.creator_applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update applications" ON public.creator_applications
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_creator_applications_updated_at 
  BEFORE UPDATE ON public.creator_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_creator_applications_user_id ON public.creator_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_creator_applications_status ON public.creator_applications(status);
CREATE INDEX IF NOT EXISTS idx_profiles_creator_status ON public.profiles(creator_status) WHERE role = 'creator';

-- Function to approve creator application
CREATE OR REPLACE FUNCTION public.approve_creator_application(
  application_id UUID,
  reviewer_id UUID,
  notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  app_user_id UUID;
BEGIN
  -- Check if reviewer is admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = reviewer_id AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Only admins can approve creator applications';
  END IF;
  
  -- Get application user ID
  SELECT user_id INTO app_user_id
  FROM public.creator_applications
  WHERE id = application_id AND status = 'pending';
  
  IF app_user_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Update application
  UPDATE public.creator_applications
  SET 
    status = 'approved',
    reviewed_by = reviewer_id,
    reviewed_at = NOW(),
    review_notes = notes,
    updated_at = NOW()
  WHERE id = application_id;
  
  -- Update user profile to creator
  UPDATE public.profiles
  SET 
    role = 'creator',
    creator_status = 'approved',
    creator_approved_date = NOW(),
    updated_at = NOW()
  WHERE id = app_user_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to admins only (enforced by function logic)
GRANT EXECUTE ON FUNCTION public.approve_creator_application(UUID, UUID, TEXT) TO authenticated;

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Check that creator role was added
SELECT unnest(enum_range(NULL::text)) as role_values 
FROM pg_type 
WHERE typname = 'profiles_role_check';

-- Test creator check function
-- SELECT public.is_creator('some-uuid-here');

-- ===========================================
-- END OF MIGRATION  
-- ===========================================
