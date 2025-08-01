-- ===========================================
-- STEP 5: ADVANCED SECURITY CONTROLS
-- Execute this step-by-step to avoid syntax errors
-- ===========================================

-- First, let's check what we have so far
SELECT 'Starting Advanced Security Controls Migration' as status;

-- ===========================================
-- 5A: CREATE DATA CLASSIFICATION TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS data_classification (
    table_name TEXT PRIMARY KEY,
    classification TEXT NOT NULL CHECK (classification IN (
        'public', 'internal', 'confidential', 'restricted'
    )),
    data_types TEXT[] DEFAULT '{}',
    retention_period INTERVAL,
    encryption_required BOOLEAN DEFAULT false,
    direct_access_allowed BOOLEAN DEFAULT true,
    access_function_required TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Verify table creation
SELECT 'Data classification table created' as status;

-- ===========================================
-- 5B: POPULATE DATA CLASSIFICATIONS
-- ===========================================

INSERT INTO data_classification (table_name, classification, data_types, encryption_required, direct_access_allowed, access_function_required) VALUES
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

-- ===========================================
-- 5C: CREATE SECURITY POLICY FUNCTION (SAFE VERSION)
-- ===========================================

-- This function will be used in UPDATE/INSERT/DELETE triggers only
-- (Not SELECT triggers, which caused the syntax error)
CREATE OR REPLACE FUNCTION log_sensitive_data_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_classification RECORD;
    v_user_role TEXT;
    v_risk_level TEXT;
BEGIN
    -- Get data classification for this table
    SELECT * INTO v_classification
    FROM data_classification
    WHERE table_name = TG_TABLE_NAME;
    
    -- Skip if table not classified
    IF NOT FOUND THEN
        RETURN COALESCE(NEW, OLD);
    END IF;
    
    -- Get user role
    v_user_role := COALESCE(auth.jwt() ->> 'role', 'user');
    
    -- Determine risk level based on classification and operation
    v_risk_level := CASE 
        WHEN v_classification.classification = 'restricted' THEN 'high'
        WHEN v_classification.classification = 'confidential' THEN 'medium'
        ELSE 'low'
    END;
    
    -- Log the operation (only for sensitive operations)
    IF TG_OP IN ('INSERT', 'UPDATE', 'DELETE') AND v_classification.classification IN ('restricted', 'confidential') THEN
        INSERT INTO security_audit_log (
            user_id, 
            action, 
            resource_type, 
            details, 
            risk_level
        ) VALUES (
            auth.uid(),
            TG_OP || '_' || TG_TABLE_NAME,
            'database_operation',
            jsonb_build_object(
                'table', TG_TABLE_NAME,
                'classification', v_classification.classification,
                'user_role', v_user_role,
                'operation', TG_OP
            ),
            v_risk_level
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$;

-- Verify function creation
SELECT 'Security policy function created' as status;

-- ===========================================
-- 5D: APPLY SECURITY TRIGGERS (SAFE OPERATIONS ONLY)
-- ===========================================

-- Apply to oauth_tokens_secure (INSERT/UPDATE/DELETE only)
DROP TRIGGER IF EXISTS oauth_tokens_security_trigger ON oauth_tokens_secure;
CREATE TRIGGER oauth_tokens_security_trigger
    AFTER INSERT OR UPDATE OR DELETE ON oauth_tokens_secure
    FOR EACH ROW EXECUTE FUNCTION log_sensitive_data_access();

-- Apply to github_connections
DROP TRIGGER IF EXISTS github_connections_security_trigger ON github_connections;
CREATE TRIGGER github_connections_security_trigger
    AFTER INSERT OR UPDATE OR DELETE ON github_connections
    FOR EACH ROW EXECUTE FUNCTION log_sensitive_data_access();

-- Apply to vercel_connections
DROP TRIGGER IF EXISTS vercel_connections_security_trigger ON vercel_connections;
CREATE TRIGGER vercel_connections_security_trigger
    AFTER INSERT OR UPDATE OR DELETE ON vercel_connections
    FOR EACH ROW EXECUTE FUNCTION log_sensitive_data_access();

-- Verify triggers
SELECT 'Security triggers applied to sensitive tables' as status;

-- ===========================================
-- 5E: CREATE ADDITIONAL SECURITY FUNCTIONS
-- ===========================================

-- Function to check if user can access restricted data
CREATE OR REPLACE FUNCTION can_access_restricted_data(
    p_table_name TEXT,
    p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_classification RECORD;
    v_user_role TEXT;
BEGIN
    -- Get table classification
    SELECT * INTO v_classification
    FROM data_classification
    WHERE table_name = p_table_name;
    
    -- If table not classified, allow access
    IF NOT FOUND THEN
        RETURN true;
    END IF;
    
    -- Get user role
    v_user_role := COALESCE(auth.jwt() ->> 'role', 'user');
    
    -- Check access permissions
    CASE v_classification.classification
        WHEN 'public' THEN
            RETURN true;
        WHEN 'internal' THEN
            RETURN p_user_id IS NOT NULL;
        WHEN 'confidential' THEN
            RETURN p_user_id IS NOT NULL AND v_user_role IN ('user', 'admin');
        WHEN 'restricted' THEN
            RETURN v_user_role = 'admin' OR 
                   (p_user_id IS NOT NULL AND v_classification.access_function_required IS NOT NULL);
        ELSE
            RETURN false;
    END CASE;
END;
$$;

-- Function to log security violations
CREATE OR REPLACE FUNCTION log_security_violation(
    p_violation_type TEXT,
    p_table_name TEXT,
    p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO security_audit_log (
        user_id,
        action,
        resource_type,
        details,
        risk_level
    ) VALUES (
        auth.uid(),
        'security_violation',
        p_violation_type,
        p_details || jsonb_build_object(
            'table', p_table_name,
            'violation_type', p_violation_type,
            'timestamp', NOW()
        ),
        'critical'
    );
END;
$$;

-- Verify security functions
SELECT 'Additional security functions created' as status;

-- ===========================================
-- 5F: VALIDATION AND SUMMARY
-- ===========================================

-- Check what we've created
SELECT 
    'Advanced Security Controls Summary' as component,
    jsonb_build_object(
        'data_classification_table', EXISTS(
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'data_classification'
        ),
        'classifications_count', (
            SELECT COUNT(*) FROM data_classification
        ),
        'security_functions', (
            SELECT COUNT(*) FROM information_schema.routines 
            WHERE routine_name IN (
                'log_sensitive_data_access', 
                'can_access_restricted_data', 
                'log_security_violation'
            )
        ),
        'security_triggers', (
            SELECT COUNT(*) FROM information_schema.triggers 
            WHERE trigger_name LIKE '%security_trigger%'
        )
    ) as status;

-- Final status
SELECT 
    CASE 
        WHEN EXISTS(SELECT 1 FROM data_classification) 
        AND EXISTS(SELECT 1 FROM information_schema.routines WHERE routine_name = 'log_sensitive_data_access')
        THEN '✅ Advanced Security Controls migration completed successfully!'
        ELSE '❌ Advanced Security Controls migration incomplete'
    END as final_status;
