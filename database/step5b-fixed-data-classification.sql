-- ===========================================
-- STEP 5B-FIXED: POPULATE DATA CLASSIFICATIONS
-- Fix for missing columns error
-- ===========================================

-- First, let's check what columns actually exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'data_classification' 
ORDER BY ordinal_position;

-- Add missing columns to data_classification table
ALTER TABLE data_classification 
ADD COLUMN IF NOT EXISTS direct_access_allowed BOOLEAN DEFAULT true;

ALTER TABLE data_classification 
ADD COLUMN IF NOT EXISTS access_function_required TEXT;

-- Verify columns were added
SELECT 'Added missing columns to data_classification table' as status;

-- Now insert the data classifications (corrected)
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed, 
    access_function_required
) VALUES
('oauth_tokens_secure', 'restricted', ARRAY['oauth', 'credentials'], true, false, 'get_oauth_token_secure'),
('github_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null),
('vercel_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null),
('security_audit_log', 'restricted', ARRAY['audit', 'security'], false, true, null),
('oauth_states', 'confidential', ARRAY['oauth', 'session'], false, true, null),
('app_deployments', 'internal', ARRAY['deployment', 'metadata'], false, true, null),
('app_generation_sessions', 'internal', ARRAY['generation', 'metadata'], false, true, null)
ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    access_function_required = EXCLUDED.access_function_required,
    updated_at = NOW();

-- Verify data insertion
SELECT 'Data classifications populated: ' || COUNT(*) || ' records' as status
FROM data_classification;

-- Show what we have
SELECT table_name, classification, data_types, encryption_required, direct_access_allowed
FROM data_classification
ORDER BY 
    CASE classification
        WHEN 'restricted' THEN 1
        WHEN 'confidential' THEN 2
        WHEN 'internal' THEN 3
        WHEN 'public' THEN 4
    END;
