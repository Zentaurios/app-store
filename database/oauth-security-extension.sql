-- ===========================================
-- OAUTH SECURITY EXTENSION MIGRATION
-- Extends existing security infrastructure
-- ===========================================
-- This migration adds OAuth security on top of existing system
-- without conflicting with wallet auth security

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- 1. EXTEND EXISTING SECURITY_AUDIT_LOG
-- ===========================================
-- Add OAuth-specific columns to existing table if they don't exist

-- Check and add columns that might be missing for OAuth security
DO $$ 
BEGIN
    -- Add risk_level column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'risk_level') THEN
        ALTER TABLE public.security_audit_log 
        ADD COLUMN risk_level TEXT DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical'));
    END IF;
    
    -- Add details column if metadata doesn't exist or rename metadata to details
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'details') THEN
        -- If metadata exists, rename it to details for consistency
        IF EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'metadata') THEN
            ALTER TABLE public.security_audit_log RENAME COLUMN metadata TO details;
        ELSE
            -- Add details column if neither exists
            ALTER TABLE public.security_audit_log ADD COLUMN details JSONB DEFAULT '{}';
        END IF;
    END IF;
    
    -- Add session_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'session_id') THEN
        ALTER TABLE public.security_audit_log ADD COLUMN session_id TEXT;
    END IF;
    
    -- Add request_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'request_id') THEN
        ALTER TABLE public.security_audit_log ADD COLUMN request_id TEXT;
    END IF;
    
    -- Add retention_until if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'security_audit_log' AND column_name = 'retention_until') THEN
        ALTER TABLE public.security_audit_log 
        ADD COLUMN retention_until TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 years';
    END IF;
END $$;

-- Update the action constraint to include OAuth actions
DO $$
BEGIN
    -- Drop existing constraint if it exists
    ALTER TABLE public.security_audit_log DROP CONSTRAINT IF EXISTS security_audit_log_action_check;
    
    -- Add comprehensive constraint including OAuth actions
    ALTER TABLE public.security_audit_log 
    ADD CONSTRAINT security_audit_log_action_check 
    CHECK (action IN (
        -- Existing actions (wallet auth)
        'wallet_connect', 'wallet_disconnect', 'profile_update', 'app_create', 'app_purchase',
        -- OAuth actions
        'token_stored', 'token_accessed', 'token_rotated', 'token_revoked',
        'oauth_connect', 'oauth_disconnect', 'suspicious_activity',
        'encryption_key_rotated', 'data_export', 'admin_access',
        'direct_token_access_blocked', 'policy_violation'
    ));
END $$;

-- ===========================================
-- 2. ENCRYPTED OAUTH TOKEN STORAGE (NEW)
-- ===========================================

CREATE TABLE IF NOT EXISTS oauth_tokens_secure (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
    
    -- Encrypted token data (AES-256-CBC)
    encrypted_access_token BYTEA NOT NULL,
    encrypted_refresh_token BYTEA,
    token_type TEXT DEFAULT 'bearer',
    scope TEXT,
    
    -- Encryption metadata
    encryption_key_id TEXT NOT NULL DEFAULT 'default',
    encryption_iv BYTEA NOT NULL,
    encryption_algorithm TEXT DEFAULT 'aes-256-cbc',
    
    -- Token metadata
    expires_at TIMESTAMPTZ,
    issued_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security tracking
    access_count INTEGER DEFAULT 0,
    last_accessed TIMESTAMPTZ,
    max_access_count INTEGER DEFAULT 1000,
    
    -- Rotation policy
    rotation_required_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
    last_rotated TIMESTAMPTZ DEFAULT NOW(),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint per user per provider
    UNIQUE(user_id, provider)
);

-- Enable RLS on oauth tokens
ALTER TABLE oauth_tokens_secure ENABLE ROW LEVEL SECURITY;

-- NO direct access policy (must use secure functions)
DROP POLICY IF EXISTS "oauth_tokens_no_direct_access" ON oauth_tokens_secure;
CREATE POLICY "oauth_tokens_no_direct_access" ON oauth_tokens_secure
    FOR ALL USING (false);

-- ===========================================
-- 3. OAUTH STATE MANAGEMENT (NEW)
-- ===========================================

CREATE TABLE IF NOT EXISTS oauth_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
    state TEXT NOT NULL UNIQUE,
    
    -- CSRF protection
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '10 minutes',
    used_at TIMESTAMPTZ,
    
    -- Security context
    ip_address INET,
    user_agent TEXT,
    
    -- Cleanup tracking
    cleanup_after TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 hour'
);

-- Enable RLS on oauth states
ALTER TABLE oauth_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "oauth_states_user_access" ON oauth_states;
CREATE POLICY "oauth_states_user_access" ON oauth_states
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 4. OAUTH CONNECTION METADATA (NEW)
-- ===========================================

CREATE TABLE IF NOT EXISTS github_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- GitHub user info (public metadata only)
    github_user_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    
    -- Connection status
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync TIMESTAMPTZ DEFAULT NOW(),
    connection_status TEXT DEFAULT 'active' CHECK (connection_status IN ('active', 'expired', 'revoked')),
    
    -- Metadata only (NO TOKENS HERE)
    scopes TEXT[] DEFAULT ARRAY['repo', 'user:email', 'read:user'],
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id),
    UNIQUE(github_user_id)
);

CREATE TABLE IF NOT EXISTS vercel_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Vercel user info (public metadata only)
    vercel_user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    
    -- Team/organization info
    team_id TEXT,
    team_name TEXT,
    
    -- Connection status
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync TIMESTAMPTZ DEFAULT NOW(),
    connection_status TEXT DEFAULT 'active' CHECK (connection_status IN ('active', 'expired', 'revoked')),
    
    -- Metadata only (NO TOKENS HERE)
    scopes TEXT[] DEFAULT ARRAY['user:read', 'project:read', 'project:write', 'deployment:read', 'deployment:write'],
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id),
    UNIQUE(vercel_user_id)
);

-- Enable RLS on connection tables
ALTER TABLE github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE vercel_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "github_connections_user_access" ON github_connections;
CREATE POLICY "github_connections_user_access" ON github_connections
    FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "vercel_connections_user_access" ON vercel_connections;
CREATE POLICY "vercel_connections_user_access" ON vercel_connections
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 5. EXTEND EXISTING APPS TABLE FOR DEPLOYMENTS
-- ===========================================

-- Add deployment tracking columns to existing apps table if they don't exist
DO $$ 
BEGIN
    -- Add GitHub deployment info
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'github_repo_url') THEN
        ALTER TABLE public.apps ADD COLUMN github_repo_url TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'github_repo_name') THEN
        ALTER TABLE public.apps ADD COLUMN github_repo_name TEXT;
    END IF;
    
    -- Add Vercel deployment info
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'vercel_project_id') THEN
        ALTER TABLE public.apps ADD COLUMN vercel_project_id TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'vercel_deployment_url') THEN
        ALTER TABLE public.apps ADD COLUMN vercel_deployment_url TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'vercel_deployment_id') THEN
        ALTER TABLE public.apps ADD COLUMN vercel_deployment_id TEXT;
    END IF;
    
    -- Add deployment status
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'deployment_status') THEN
        ALTER TABLE public.apps ADD COLUMN deployment_status TEXT DEFAULT 'draft' 
        CHECK (deployment_status IN ('draft', 'building', 'deployed', 'failed'));
    END IF;
    
    -- Add generation tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'generation_session_id') THEN
        ALTER TABLE public.apps ADD COLUMN generation_session_id UUID;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'ai_model') THEN
        ALTER TABLE public.apps ADD COLUMN ai_model TEXT DEFAULT 'v0';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'apps' AND column_name = 'generation_prompt') THEN
        ALTER TABLE public.apps ADD COLUMN generation_prompt TEXT;
    END IF;
END $$;

-- ===========================================
-- 6. APP GENERATION SESSIONS (NEW)
-- ===========================================

CREATE TABLE IF NOT EXISTS app_generation_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Generation request
    prompt TEXT NOT NULL,
    enhanced_prompt TEXT,
    platform_targets TEXT[] NOT NULL,
    
    -- AI model info
    ai_model TEXT DEFAULT 'v0',
    model_version TEXT,
    
    -- Generation status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'generating', 'completed', 'failed', 'cancelled'
    )),
    
    -- Results
    generated_code JSONB,
    file_structure JSONB,
    dependencies JSONB,
    
    -- Performance tracking
    generation_time_seconds INTEGER,
    tokens_used INTEGER,
    
    -- Error handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    
    -- Timestamps
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on generation sessions
ALTER TABLE app_generation_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "generation_sessions_user_access" ON app_generation_sessions;
CREATE POLICY "generation_sessions_user_access" ON app_generation_sessions
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 7. DEPLOYMENT LOGS (NEW)
-- ===========================================

CREATE TABLE IF NOT EXISTS deployment_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.apps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Log entry
    log_level TEXT NOT NULL CHECK (log_level IN ('debug', 'info', 'warn', 'error')),
    message TEXT NOT NULL,
    details JSONB DEFAULT '{}',
    
    -- Context
    step TEXT, -- e.g., 'github_repo_creation', 'vercel_deployment', 'domain_setup'
    provider TEXT, -- e.g., 'github', 'vercel', 'system'
    
    -- Timestamp
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on deployment logs
ALTER TABLE deployment_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deployment_logs_user_access" ON deployment_logs;
CREATE POLICY "deployment_logs_user_access" ON deployment_logs
    FOR SELECT USING (user_id = auth.uid());

-- ===========================================
-- 8. SECURE TOKEN ACCESS FUNCTIONS
-- ===========================================

-- Function to safely store OAuth tokens
CREATE OR REPLACE FUNCTION store_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT,
    p_access_token TEXT,
    p_refresh_token TEXT DEFAULT NULL,
    p_token_type TEXT DEFAULT 'bearer',
    p_scope TEXT DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_encryption_key BYTEA;
    v_iv BYTEA;
    v_encrypted_access_token BYTEA;
    v_encrypted_refresh_token BYTEA;
    v_token_id UUID;
BEGIN
    -- Get encryption key from environment
    v_encryption_key := decode(current_setting('app.oauth_master_key', true), 'hex');
    
    -- Generate random IV for each encryption
    v_iv := gen_random_bytes(16);
    
    -- Encrypt access token
    v_encrypted_access_token := encrypt_iv(
        convert_to(p_access_token, 'UTF8'),
        v_encryption_key,
        v_iv,
        'aes-cbc'
    );
    
    -- Encrypt refresh token if provided
    IF p_refresh_token IS NOT NULL THEN
        v_encrypted_refresh_token := encrypt_iv(
            convert_to(p_refresh_token, 'UTF8'),
            v_encryption_key,
            v_iv,
            'aes-cbc'
        );
    END IF;
    
    -- Insert or update token
    INSERT INTO oauth_tokens_secure (
        user_id, provider, encrypted_access_token, encrypted_refresh_token,
        token_type, scope, expires_at, encryption_iv
    ) VALUES (
        p_user_id, p_provider, v_encrypted_access_token, v_encrypted_refresh_token,
        p_token_type, p_scope, p_expires_at, v_iv
    )
    ON CONFLICT (user_id, provider) DO UPDATE SET
        encrypted_access_token = EXCLUDED.encrypted_access_token,
        encrypted_refresh_token = EXCLUDED.encrypted_refresh_token,
        token_type = EXCLUDED.token_type,
        scope = EXCLUDED.scope,
        expires_at = EXCLUDED.expires_at,
        encryption_iv = EXCLUDED.encryption_iv,
        access_count = 0,
        last_rotated = NOW(),
        updated_at = NOW()
    RETURNING id INTO v_token_id;
    
    -- Log the token storage using existing audit log
    INSERT INTO public.security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_stored', 'oauth_token', v_token_id,
        jsonb_build_object('provider', p_provider, 'scope', p_scope),
        'medium'
    );
    
    RETURN v_token_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to safely retrieve OAuth tokens
CREATE OR REPLACE FUNCTION get_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT
)
RETURNS TABLE(
    access_token TEXT,
    refresh_token TEXT,
    token_type TEXT,
    scope TEXT,
    expires_at TIMESTAMPTZ,
    access_count INTEGER
) AS $$
DECLARE
    v_encryption_key BYTEA;
    v_record RECORD;
BEGIN
    -- Get encryption key from environment
    v_encryption_key := decode(current_setting('app.oauth_master_key', true), 'hex');
    
    -- Get encrypted token data
    SELECT * INTO v_record
    FROM oauth_tokens_secure
    WHERE oauth_tokens_secure.user_id = p_user_id 
    AND oauth_tokens_secure.provider = p_provider;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Check access limits
    IF v_record.access_count >= v_record.max_access_count THEN
        -- Log policy violation using existing audit log
        INSERT INTO public.security_audit_log (
            user_id, action, resource_type, resource_id, details, risk_level
        ) VALUES (
            p_user_id, 'policy_violation', 'oauth_token', v_record.id,
            jsonb_build_object('reason', 'access_limit_exceeded', 'provider', p_provider),
            'high'
        );
        
        RAISE EXCEPTION 'Token access limit exceeded';
    END IF;
    
    -- Update access tracking
    UPDATE oauth_tokens_secure
    SET 
        access_count = access_count + 1,
        last_accessed = NOW()
    WHERE oauth_tokens_secure.user_id = p_user_id 
    AND oauth_tokens_secure.provider = p_provider;
    
    -- Log token access using existing audit log
    INSERT INTO public.security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_accessed', 'oauth_token', v_record.id,
        jsonb_build_object('provider', p_provider),
        'low'
    );
    
    -- Decrypt and return tokens
    RETURN QUERY SELECT
        convert_from(decrypt_iv(
            v_record.encrypted_access_token,
            v_encryption_key,
            v_record.encryption_iv,
            'aes-cbc'
        ), 'UTF8') as access_token,
        CASE 
            WHEN v_record.encrypted_refresh_token IS NOT NULL THEN
                convert_from(decrypt_iv(
                    v_record.encrypted_refresh_token,
                    v_encryption_key,
                    v_record.encryption_iv,
                    'aes-cbc'
                ), 'UTF8')
            ELSE NULL
        END as refresh_token,
        v_record.token_type,
        v_record.scope,
        v_record.expires_at,
        v_record.access_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to revoke OAuth tokens
CREATE OR REPLACE FUNCTION revoke_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    v_token_id UUID;
BEGIN
    -- Get token ID for logging
    SELECT id INTO v_token_id
    FROM oauth_tokens_secure
    WHERE user_id = p_user_id AND provider = p_provider;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Delete the token
    DELETE FROM oauth_tokens_secure
    WHERE user_id = p_user_id AND provider = p_provider;
    
    -- Log the revocation using existing audit log
    INSERT INTO public.security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_revoked', 'oauth_token', v_token_id,
        jsonb_build_object('provider', p_provider),
        'medium'
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up expired OAuth states
CREATE OR REPLACE FUNCTION cleanup_expired_oauth_states()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM oauth_states WHERE cleanup_after < NOW();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to run security maintenance
CREATE OR REPLACE FUNCTION run_security_maintenance()
RETURNS VOID AS $$
BEGIN
    -- Clean up expired OAuth states
    PERFORM cleanup_expired_oauth_states();
    
    -- Clean up old audit logs (older than retention period)
    DELETE FROM public.security_audit_log 
    WHERE retention_until IS NOT NULL AND retention_until < NOW();
    
    -- Update access counts for old tokens
    UPDATE oauth_tokens_secure 
    SET rotation_required_at = NOW() + INTERVAL '30 days'
    WHERE last_rotated < NOW() - INTERVAL '30 days';
    
    RAISE NOTICE 'Security maintenance completed at %', NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- 9. UPDATE DATA CLASSIFICATION (EXTEND EXISTING)
-- ===========================================

-- Update data classification for OAuth tables
INSERT INTO data_classification (table_name, classification, data_types, encryption_required, direct_access_allowed, access_function_required, updated_at) VALUES
('oauth_tokens_secure', 'restricted', ARRAY['oauth', 'credentials'], true, false, 'get_oauth_token_secure', NOW()),
('oauth_states', 'confidential', ARRAY['csrf', 'session'], false, true, null, NOW()),
('github_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null, NOW()),
('vercel_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null, NOW()),
('app_generation_sessions', 'internal', ARRAY['ai', 'generation'], false, true, null, NOW()),
('deployment_logs', 'internal', ARRAY['audit', 'deployment'], false, true, null, NOW())
ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    access_function_required = EXCLUDED.access_function_required,
    updated_at = NOW();

-- ===========================================
-- 10. GRANT PERMISSIONS
-- ===========================================

-- Grant necessary permissions for the application
GRANT SELECT, INSERT, UPDATE, DELETE ON oauth_states TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON github_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vercel_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON app_generation_sessions TO authenticated;
GRANT SELECT ON deployment_logs TO authenticated;

-- Grant execute permissions on secure functions
GRANT EXECUTE ON FUNCTION store_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION get_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_oauth_states TO authenticated;
GRANT EXECUTE ON FUNCTION run_security_maintenance TO authenticated;

-- ===========================================
-- MIGRATION COMPLETE
-- ===========================================

-- Log the migration completion using existing audit log
INSERT INTO public.security_audit_log (
    action, resource_type, details, risk_level
) VALUES (
    'admin_access', 'database_migration',
    jsonb_build_object(
        'migration', 'oauth_security_extension_complete',
        'extended_tables', ARRAY['security_audit_log', 'apps'],
        'new_tables', ARRAY[
            'oauth_tokens_secure', 'oauth_states',
            'github_connections', 'vercel_connections', 
            'app_generation_sessions', 'deployment_logs'
        ],
        'functions_created', ARRAY[
            'store_oauth_token_secure', 'get_oauth_token_secure', 
            'revoke_oauth_token_secure', 'cleanup_expired_oauth_states',
            'run_security_maintenance'
        ]
    ),
    'medium'
);

-- ===========================================
-- VALIDATION QUERIES
-- ===========================================

-- Check that tables were created
SELECT 'OAuth Security Extension Complete! ✅' as status;

SELECT 'Extended existing table: security_audit_log' as extended_table;

SELECT 'Created ' || count(*) || ' new OAuth security tables' as new_tables_created 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'oauth_tokens_secure', 'oauth_states',
    'github_connections', 'vercel_connections', 
    'app_generation_sessions', 'deployment_logs'
);

SELECT 'Created ' || count(*) || ' secure functions' as functions_created
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN (
    'store_oauth_token_secure', 'get_oauth_token_secure',
    'revoke_oauth_token_secure', 'cleanup_expired_oauth_states',
    'run_security_maintenance'
);
