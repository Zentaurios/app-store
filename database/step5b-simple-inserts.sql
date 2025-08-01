-- ===========================================
-- STEP 5B-SIMPLE: INSERT DATA CLASSIFICATIONS ONE BY ONE
-- ===========================================

-- Insert oauth_tokens_secure classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed, 
    access_function_required
) VALUES (
    'oauth_tokens_secure', 
    'restricted', 
    ARRAY['oauth', 'credentials'], 
    true, 
    false, 
    'get_oauth_token_secure'
);

-- Insert github_connections classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'github_connections', 
    'confidential', 
    ARRAY['profile', 'oauth_metadata'], 
    false, 
    true
);

-- Insert vercel_connections classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'vercel_connections', 
    'confidential', 
    ARRAY['profile', 'oauth_metadata'], 
    false, 
    true
);

-- Insert security_audit_log classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'security_audit_log', 
    'restricted', 
    ARRAY['audit', 'security'], 
    false, 
    true
);

-- Insert oauth_states classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'oauth_states', 
    'confidential', 
    ARRAY['oauth', 'session'], 
    false, 
    true
);

-- Insert app_deployments classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'app_deployments', 
    'internal', 
    ARRAY['deployment', 'metadata'], 
    false, 
    true
);

-- Insert app_generation_sessions classification
INSERT INTO data_classification (
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed
) VALUES (
    'app_generation_sessions', 
    'internal', 
    ARRAY['generation', 'metadata'], 
    false, 
    true
);

-- Verify all data was inserted
SELECT 'Data classifications inserted: ' || COUNT(*) || ' records' as status
FROM data_classification;

-- Show the results
SELECT 
    table_name, 
    classification, 
    data_types, 
    encryption_required, 
    direct_access_allowed,
    access_function_required
FROM data_classification
ORDER BY 
    CASE classification
        WHEN 'restricted' THEN 1
        WHEN 'confidential' THEN 2
        WHEN 'internal' THEN 3
        WHEN 'public' THEN 4
    END,
    table_name;
