-- ===========================================
-- STEP 5B-UPSERT: INSERT OR UPDATE DATA CLASSIFICATIONS
-- Handles existing records gracefully
-- ===========================================

-- First, let's see what's already there
SELECT 'Current data classifications:' as status;
SELECT table_name, classification FROM data_classification ORDER BY table_name;

-- Now insert or update each classification using UPSERT
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed, 
    access_function_required,
    updated_at
) VALUES (
    'oauth_tokens_secure', 
    'restricted', 
    ARRAY['oauth', 'credentials'], 
    true, 
    false, 
    'get_oauth_token_secure',
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    access_function_required = EXCLUDED.access_function_required,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'github_connections', 
    'confidential', 
    ARRAY['profile', 'oauth_metadata'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'vercel_connections', 
    'confidential', 
    ARRAY['profile', 'oauth_metadata'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'security_audit_log', 
    'restricted', 
    ARRAY['audit', 'security'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'oauth_states', 
    'confidential', 
    ARRAY['oauth', 'session'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'app_deployments', 
    'internal', 
    ARRAY['deployment', 'metadata'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    updated_at
) VALUES (
    'app_generation_sessions', 
    'internal', 
    ARRAY['generation', 'metadata'], 
    false, 
    true,
    NOW()
) ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    updated_at = NOW();

-- Verify all data was inserted/updated
SELECT 'Final data classifications: ' || COUNT(*) || ' records' as status
FROM data_classification;

-- Show the complete results
SELECT 
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    access_function_required,
    updated_at
FROM data_classification
ORDER BY 
    CASE classification
        WHEN 'restricted' THEN 1
        WHEN 'confidential' THEN 2
        WHEN 'internal' THEN 3
        WHEN 'public' THEN 4
    END,
    table_name;

SELECT '✅ Step 5B completed - Data classifications configured' as final_status;
